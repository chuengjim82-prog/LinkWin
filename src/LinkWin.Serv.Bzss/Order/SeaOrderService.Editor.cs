using static LinkWin.Repo.Bzss.Order.SeaTables;
using LinkWin.Dtos.Bzss.Order;
using LinkWin.Repo.Bzss.Order;

namespace LinkWin.Serv.Bzss.Order;

public sealed partial class SeaOrderService
{
    // The header lock, request replay check and transaction are shared with Execute.
    // Only explicitly removed rows are deleted. Unchanged rows may be omitted.
    async Task SaveDetails(SeaEditor? input, SeaCommand cmd, long id, Row bill, Row invoice, List<Row> boxes)
    {
        var draft = cmd.Action == "saveOrder";
        var forReview = cmd.Action == "confirm";
        // Multiple goods lines on one container need distinct tracking identifiers.
        SeaCommand Child(string action) => cmd with { RequestId = Guid.NewGuid(), Action = action };

        // 未修改的提单、发票不会随编辑请求传入，提交时仍要按顺序核对已保存的资料。
        if (input?.Bill != null)
        {
            var data = await PrepareBill(cmd with { Values = input.Bill }, draft);
            await SaveRow(Child("bill"), id, Bill, bill, data);
        }
        else if (forReview)
        {
            Require(!string.IsNullOrWhiteSpace(bill.Text("WaybillNo")), "请填写提单号");
            await ValidateBrokerCode(bill);
        }
        if (input?.Invoice != null)
        {
            var data = Fields(cmd with { Values = input.Invoice }, InvoiceFields, draft);
            await SaveRow(Child("invoice"), id, Invoice, invoice, data);
            invoice = data;
            await db.LinkInvoiceAsync(id, data.Number("Id"));
        }
        else if (forReview)
        {
            Require(!string.IsNullOrWhiteSpace(invoice.Text("InvoiceNo")), "请填写发票号");
            var currency = invoice.Text("Currency").Trim();
            Require(currency.Length > 0, "请填写币种");
            Require(currency.Length == 3 && currency.All(char.IsAsciiLetter), "币种须为三位字母代码");
        }
        if (input == null) return;

        var byBox = boxes.ToDictionary(x => x.Number("Id"));
        var byGoods = (await db.LockGoodsAsync(id)).ToDictionary(x => x.Number("Id"));
        var boxIds = byBox.Keys.ToDictionary(k => k);
        var touchedBoxes = new HashSet<long>();
        var touchedGoods = new HashSet<long>();

        Row BoxRow(long key, string? version)
        {
            Require(key != 0 && touchedBoxes.Add(key), "货柜标识重复或无效");
            if (key < 0) return new();
            Require(byBox.TryGetValue(key, out var b) && b.Text("RowVer") == version, "货柜不属于本单或已更新");
            return b!;
        }
        Row GoodsRow(long key)
        {
            Require(key != 0 && touchedGoods.Add(key), "商品标识重复或无效");
            if (key < 0) return new();
            Require(byGoods.ContainsKey(key), "商品不属于本单或已移除");
            return byGoods[key];
        }

        foreach (var key in input.RemovedGoods)
        {
            Require(key > 0);
            await SaveRow(Child("removeGoods"), id, Goods, GoodsRow(key), new() { ["IsDeleted"] = true });
        }
        foreach (var target in input.RemovedBoxes)
        {
            var cid = target.ContainerId;
            Require(cid > 0);
            var original = BoxRow(cid, target.RowVer);
            Require(!await db.HasContainerServicesAsync(cid), "该柜已有附件或费用，不能移除");
            boxIds.Remove(cid);
            await SaveRow(Child("removeBox"), id, Box, original, new() { ["IsDeleted"] = true }, cid);
        }
        foreach (var line in input.Boxes)
        {
            var original = BoxRow(line.Key, line.RowVer);
            var data = Fields(cmd with { Values = line.Values }, BoxFields, draft);
            if (data["ContainerNo"] != null)
                data["ContainerNo"] = string.Concat(data.Text("ContainerNo").Where(c => !char.IsWhiteSpace(c))).ToUpperInvariant();
            await SaveRow(Child("box"), id, Box, original, data, original.Count == 0 ? null : line.Key);
            boxIds[line.Key] = data.Number("Id");
        }
        if (forReview) Require(boxIds.Count > 0, "提交审核前请至少添加一条货柜明细");
        foreach (var line in input.Goods)
        {
            var original = GoodsRow(line.Key);
            var data = Fields(cmd with { Values = line.Values }, GoodsFields, draft);
            if (line.BoxKey is long key) Require(boxIds.ContainsKey(key), "请选择本单有效货柜");
            data["ContainerId"] = line.BoxKey is long k ? boxIds[k] : null;
            data["InvoiceId"] = invoice.GetValueOrDefault("Id");
            await SaveRow(Child("goods"), id, Goods, original, data, (long?)data["ContainerId"]);
        }

        // Validate the final state, including untouched lines, before committing any changes.
        Require(!await db.HasOrphanedGoodsAsync(id), "请先重新分配已移除货柜的商品");
        if (invoice.Text("Currency").Length > 0)
            Require(!await db.HasOtherCurrencyAsync(id, invoice.Text("Currency")), "商品币种与发票不一致");
    }
}
