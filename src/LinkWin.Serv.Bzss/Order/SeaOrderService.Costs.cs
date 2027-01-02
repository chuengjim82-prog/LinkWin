using System.Text.Json;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Order;
using LinkWin.Repo.Bzss.Order;
using static LinkWin.Repo.Bzss.Order.SeaTables;

namespace LinkWin.Serv.Bzss.Order;

public sealed partial class SeaOrderService
{
    // 将建单或改选产品时的规则随订单轨迹保存，后续新增货柜不再读取已变更的模板。
    async Task<List<Row>> GenerateCosts(int id, Row header, bool replace)
    {
        var rules = await db.CostRulesAsync(header.Number("ServNameId"), header.Number("ServTypeId"));
        foreach (var rule in rules)
        {
            Require(rule.Number("ObjType") is 1 or 2 && rule.Number("PayFeeType") is 1 or 2 or 3
                && !string.IsNullOrWhiteSpace(rule.Text("SuppType")),
                $"请检查产品费用规则 {rule.Number("ServItemCostId")} 的操作对象、缴费类型和供应商类别");
        }
        Require(await db.GenerateCostsAsync(id, JsonSerializer.Serialize(rules), replace),
            "已有产品费用办理记录，不能更换产品服务或业务子类");
        return rules;
    }

    async Task CheckRequiredCosts(int id, int? box, int stage, int finalStage, bool completing)
    {
        var missing = await db.OutstandingCostsAsync(id, box, stage, finalStage, completing);
        if (missing.Count == 0) return;
        await ResolveCatalogAsync(missing, default, ("NameLtId", "FeeName"));
        var names = missing.Select(x => x.Text("FeeName") is { Length: > 0 } name ? name : "#" + x.Number("FeeItemId"));
        throw new BusinessException(MessageKeys.RequiredPayments(string.Join("、", names)));
    }

    async Task<Row> CostDetails(SeaCommand cmd, string category)
    {
        var data = Fields(cmd, "SupplierId* Currency* Amount* Remark");
        Require(data.Number("SupplierId") <= int.MaxValue && await db.IsCostSupplierAsync(data.Number("SupplierId"), category),
            "请选择符合费用项目类别的有效供应商");
        var amount = (decimal)data["Amount"]!;
        Require(amount is > 0 and < 10000000000000000m && decimal.Round(amount, 2) == amount,
            "缴费金额必须大于零，最多保留两位小数");
        if (data["Remark"] is string remark)
            Require(remark.Length <= 255 && await db.FitsVarcharAsync(remark, 255), "费用备注超过 255 字节或包含不支持的字符");
        return data;
    }

    async Task ProcessCost(SeaCommand cmd, string reason)
    {
        var id = cmd.OrderId;
        var box = cmd.ContainerId;
        if (cmd.Action == "fee" || (cmd.ItemId == null && cmd.Action is "feeApply" or "feeCustomer"))
        {
            Require(cmd.ItemId == null, "登记费用不能指定已有记录");
            var entry = Fields(cmd, "FeeItemId* PayFeeType*");
            Require(entry.Number("FeeItemId") <= int.MaxValue && entry.Number("PayFeeType") is 1 or 2 or 3,
                "请选择有效的费用项目和缴费类型");
            var category = await db.FeeSupplierTypeAsync(entry.Number("FeeItemId"));
            Require(!string.IsNullOrWhiteSpace(category), "费用项目未设置供应商类别");
            var details = await CostDetails(cmd, category);
            foreach (var field in details) entry.Add(field.Key, field.Value);
            entry["ObjType"] = box == null ? 1 : 2;
            entry["ObjectId"] = box ?? id;
            entry["ServItemCostId"] = 0;
            entry["ServStatusId"] = 0;
            if (cmd.Action != "fee")
                Require((cmd.Action == "feeCustomer") == (entry.Number("PayFeeType") == 2), "缴费类型与操作不符");
            entry["CostStatusi"] = cmd.Action switch { "feeApply" => 1, "feeCustomer" => 3, _ => 0 };
            entry["SuppType"] = category;
            entry["IsRequired"] = false;
            entry["IsDeleted"] = false;
            await SaveRow(cmd, id, Cost, new(), entry, box);
            if (cmd.Action == "feeApply") await CreatePayment(cmd, entry, entry);
            return;
        }

        Require(cmd.ItemId > 0, "请选择本单费用");
        var cost = await db.LockCostAsync(id, cmd.ItemId.GetValueOrDefault());
        Require(cost.Number("ObjType") == (box == null ? 1 : 2) && cost.Number("ObjectId") == (box ?? id),
            "费用与当前提单或货柜不匹配");
        var status = cost.Number("CostStatusi");
        var payType = cost.Number("PayFeeType");
        var data = new Row();
        if (cmd.Action is "feeApply" or "feeCustomer")
        {
            var customer = cmd.Action == "feeCustomer";
            Require(status is 0 or 4 && (customer ? payType == 2 : payType is 1 or 3), "缴费类型或费用状态不允许该操作");
            data = await CostDetails(cmd, cost.Text("SuppType"));
            data["CostStatusi"] = customer ? 3 : 1;
        }
        else
        {
            if (cmd.Action == "feePaid") await db.FinanceEventAsync(id, "feePaid");
            Require(await CanApprove(), "无费用审核或确认付款权限");
            Require(payType is 1 or 3 && status == (cmd.Action == "feePaid" ? 2 : 1), "请核对当前费用状态");
            if (cmd.Action == "feeReturn")
                Require(reason.Length is > 0 and <= 500 && cmd.Values["Reason"].ValueKind == JsonValueKind.String,
                    "请填写退回原因，最多 500 字");
            else
                Require(Convert.ToDecimal(cost["Amount"]) > 0 && cost.Text("Currency").Length == 3
                    && await db.IsCostSupplierAsync(cost.Number("SupplierId"), cost.Text("SuppType")),
                    "请核对缴费金额、币种及供应商类别");
            data["CostStatusi"] = cmd.Action switch { "feeReturn" => 4, "feeApprove" => 2, _ => 3 };
        }
        await SaveRow(cmd, id, Cost, cost, data, box);
        if (cmd.Action == "feeApply") await CreatePayment(cmd, cost, data);
        if (cmd.Action is "feeApprove" or "feeReturn" or "feePaid")
            await UpdatePayment(cmd, cost, data.Number("CostStatusi"), reason);
        if (cmd.Action == "feeApprove") await db.FinanceEventAsync(id, "cost");
    }
}
