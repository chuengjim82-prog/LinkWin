using LinkWin.Dtos.Bzss.Order;
using LinkWin.Repo.Bzss.Order;
using static LinkWin.Repo.Bzss.Order.SeaTables;

namespace LinkWin.Serv.Bzss.Order;

public sealed partial class SeaOrderService
{
    async Task CreatePayment(SeaCommand cmd, Row cost, Row values)
    {
        var data = Fields(cmd, "PayMethod* SadadNo InvoiceFileId");
        var method = data.Text("PayMethod");
        Require(method is "SADAD-ESAL" or "SADAD-ONETIME" or "Cash" or "Transfer", "请选择有效的付款方式");
        if (method.StartsWith("SADAD-", StringComparison.Ordinal))
        {
            var no = data.Text("SadadNo");
            Require(no.Length is > 0 and <= 64 && no.All(c => char.IsAsciiLetterOrDigit(c) || c == '-'),
                "请填写 SADAD 编号，最多 64 位字母、数字或连字符");
        }
        else data["SadadNo"] = null;

        if (data.Number("InvoiceFileId") > 0)
        {
            var file = await db.RequireAttachmentAsync(cmd.OrderId, data.Number("InvoiceFileId"));
            data["InvoiceFileName"] = file["FileNameO"];
        }
        data["OrderId"] = cmd.OrderId;
        data["ServiceCostId"] = cost.Number("Id");
        data["FeeItemId"] = cost.Number("FeeItemId");
        data["PayFeeType"] = cost.Number("PayFeeType");
        foreach (var key in new[] { "SupplierId", "Currency", "Amount", "Remark" }) data[key] = values[key];
        data["Statusi"] = 1;
        data["ApplyUserId"] = user.UserId;
        data["ApplyTime"] = DateTime.UtcNow;
        await db.Insert(PaymentApply, data);
    }

    async Task UpdatePayment(SeaCommand cmd, Row cost, int status, string reason)
    {
        var payment = (await db.LockPaymentAsync(cmd.OrderId, cost.Number("Id"))).SingleOrDefault();
        if (payment == null) return; // 上线前已在审核或付款中的费用没有申请快照。
        Require(payment.Number("Statusi") == cost.Number("CostStatusi"), "付款申请与费用状态不一致");
        var data = new Row { ["Statusi"] = status };
        if (status is 2 or 4)
        {
            data["AuditUserId"] = user.UserId;
            data["AuditTime"] = DateTime.UtcNow;
            data["AuditRemark"] = status == 4 ? reason : null;
        }
        await db.Update(PaymentApply, cmd.OrderId, payment.Number("Id"), data);
    }
}
