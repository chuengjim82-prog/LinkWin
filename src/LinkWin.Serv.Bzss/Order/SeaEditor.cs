using LinkWin.Dtos.Bzss.Order;
using LinkWin.Repo.Bzss.Order;

namespace LinkWin.Serv.Bzss.Order;

public sealed partial class SeaOrderService
{
    // The header lock, request replay check and transaction are shared with Execute.
    // Only explicitly removed rows are deleted. Unchanged rows may be omitted.
    async Task SaveDetails(SeaEditor input, SeaCommand cmd, long id, Row bill, Row invoice, List<Row> boxes)
    {
        var byBox = boxes.ToDictionary(x => x.Number("Id"));
        var byGoods = (await db.Query($"select {GoodsColumns},IsDeleted from dbo.tb_OdrHy_GoodsInfo with(updlock) where OrderId=@id and IsDeleted=0",
            new { id })).ToDictionary(x => x.Number("Id"));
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

        // Multiple goods lines on one container need distinct tracking identifiers.
        SeaCommand Child(string action) => cmd with { RequestId = Guid.NewGuid(), Action = action };
        if (input.Bill != null)
        {
            var data = Fields(cmd with { Values = input.Bill }, BillFields);
            await SaveRow(Child("bill"), id, Bill, bill, data);
        }
        if (input.Invoice != null)
        {
            var data = Fields(cmd with { Values = input.Invoice }, InvoiceFields);
            await SaveRow(Child("invoice"), id, Invoice, invoice, data);
            invoice = data;
            await LinkInvoice(id, data.Number("Id"));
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
            Require((await db.Query("""
                select Id from dbo.tb_Order_ServiceAttn where ContainerId=@cid and IsDeleted=0
                union all select Id from dbo.tb_Order_ServiceCost where ContainerId=@cid and IsDeleted=0
                """, new { cid })).Count == 0, "该柜已有附件或费用，不能移除");
            boxIds.Remove(cid);
            await SaveRow(Child("removeBox"), id, Box, original, new() { ["IsDeleted"] = true }, cid);
        }
        foreach (var line in input.Boxes)
        {
            var original = BoxRow(line.Key, line.RowVer);
            var data = Fields(cmd with { Values = line.Values }, BoxFields);
            data["ContainerNo"] = string.Concat(data.Text("ContainerNo").Where(c => !char.IsWhiteSpace(c))).ToUpperInvariant();
            await SaveRow(Child("box"), id, Box, original, data, original.Count == 0 ? null : line.Key);
            boxIds[line.Key] = data.Number("Id");
        }
        foreach (var line in input.Goods)
        {
            var original = GoodsRow(line.Key);
            var data = Fields(cmd with { Values = line.Values }, GoodsFields);
            if (line.BoxKey is long key) Require(boxIds.ContainsKey(key), "请选择本单有效货柜");
            data["ContainerId"] = line.BoxKey is long k ? boxIds[k] : null;
            data["InvoiceId"] = invoice.GetValueOrDefault("Id");
            await SaveRow(Child("goods"), id, Goods, original, data, (long?)data["ContainerId"]);
        }

        // Validate the final state, including untouched lines, before committing any changes.
        Require((await db.Query("""
            select top 1 g.Id from dbo.tb_OdrHy_GoodsInfo g
            left join dbo.tb_OdrHy_Container c on c.OrderId=g.OrderId and c.Id=g.ContainerId and c.IsDeleted=0
            where g.OrderId=@id and g.IsDeleted=0 and g.ContainerId is not null and c.Id is null
            """, new { id })).Count == 0, "请先重新分配已移除货柜的商品");
        if (invoice.Count > 0)
            Require((await db.Query("""
                select top 1 Id from dbo.tb_OdrHy_GoodsInfo where OrderId=@id and IsDeleted=0
                and (Currency is null or Currency<>@currency)
                """, new { id, currency = invoice["Currency"] })).Count == 0, "商品币种与发票不一致");
    }
}
