using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using LinkWin.Core.Dtos;
using LinkWin.Core.Localization;
using LinkWin.Dtos.Bzss.Finis;
using LinkWin.Repo.Base.Basc;
using LinkWin.Repo.Bzss.Order;
using static LinkWin.Serv.Bzss.Finis.SettlementPricing;

namespace LinkWin.Serv.Bzss.Finis;

public sealed class SettlementService(ISeaRepository db, ILanguageResourceService texts, ICurrencyRepository currencies) : ISettlementService
{
    static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);
    static string Serialize(object data) => JsonSerializer.Serialize(data, Json);
    static string Version(string data) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(data)));
    static void Check(bool ok, string error)
    {
        if (!ok) throw new BusinessException(error);
    }

    async Task Translate(List<Row> rows, CancellationToken ct)
    {
        var names = await texts.ResolveDisplayNamesAsync(rows.Select(r => (r.Number("NameLtId"), (string?)r.Text("NameLtCn"))), ct);
        foreach (var row in rows) row["DisplayName"] = names.GetValueOrDefault(row.Number("NameLtId")) ?? row.Text("NameLtCn");
    }

    public Task<object> Execute(string side, string access, SettlementRequest req, CancellationToken ct) =>
        db.RunTransactionAsync<object>(async () =>
        {
            var admin = await db.IsAdminAsync();
            async Task<string[]> Rights(string direction)
            {
                var module = direction == "AR" ? "receivable" : "payable";
                return admin ? ["view", "edit", "approve", "configure"] :
                    (await db.SettlementAccess(module)).Select(r => r.Text("CrudCode").Split('.').Last()).Distinct().ToArray();
            }
            var rights = await Rights(side);
            Check(rights.Contains("view") && rights.Contains(access), "无此确认操作权限");
            if (access == "configure") return await Configure(side, req, ct);
            if (access == "view" && req.Action == "list")
            {
                Check(req.Page is > 0 and <= 1000000 && req.Size is > 0 and <= 200 && req.Status is >= 0 and <= 4, "分页参数错误");
                var rows = await db.SettlementList(side, req.Keyword?.Trim() ?? "", req.Status, (req.Page - 1) * req.Size, req.Size);
                await Translate(rows, ct);
                return new
                {
                    rights,
                    total = rows.FirstOrDefault()?.Number("Total") ?? 0,
                    rows = rows.Select(r => new
                    {
                        id = r.Number("Id"),
                        number = r.Text("OrderNo"),
                        bill = r.Text("WaybillNo"),
                        customer = r.Text("Customer"),
                        product = r.Text("DisplayName"),
                        stage = r.Number("Status2i"),
                        status = r.Number("Statusi"),
                        revision = r.Number("Revision"),
                        by = r.Text("CreatorNic"),
                        bills = JsonSerializer.Deserialize<JsonElement>(r["Bills"] as string ?? "[]")
                    })
                };
            }
            var order = await db.LockOrderAsync(req.OrderId);
            int id = req.OrderId;
            var history = await db.SettlementHistory(side, id);
            var last = history.FirstOrDefault();
            int status = last?.Number("Statusi") ?? 1, revision = last?.Number("Id") ?? 0;
            var original = last == null ? new SettlementInput() : JsonSerializer.Deserialize<SettlementInput>(last.Text("InputJson"), Json)!;
            var stored = last == null ? null : JsonSerializer.Deserialize<Result>(last.Text("SnapshotJson"), Json);
            var eligible = order.Number("Status2i") is >= 30 and < 90 ||
                order.Number("Status2Id") == 0 && order.Number("Status1i") is 30 or 90;
            Check(eligible || last != null, "订单尚未通过审核或已取消");
            if (req.Action != "detail") Check(revision == req.Revision, "确认单已更新，请重新打开");
            var reason = req.Reason?.Trim() ?? "";
            Check(reason.Length <= 500, "原因最多500字");
            async Task<object> Save(int next, SettlementInput input, Result snapshot)
            {
                int key = await db.Insert("tb_Finis_Confirmation", new Row
                {
                    ["Side"] = side,
                    ["OrderId"] = id,
                    ["PreviousId"] = last?.Number("Id"),
                    ["Statusi"] = next,
                    ["Operation"] = req.Action,
                    ["Reason"] = reason,
                    ["InputJson"] = Serialize(input),
                    ["SnapshotJson"] = Serialize(snapshot)
                });
                foreach (var bill in snapshot.Lines.GroupBy(l => (l.PartyId, l.Currency)))
                    await db.Insert("tb_Finis_ConfirmBill", new Row
                    {
                        ["ConfirmationId"] = key,
                        ["PartyId"] = bill.Key.PartyId,
                        ["Currency"] = bill.Key.Currency,
                        ["Amount"] = bill.Sum(l => l.Amount),
                        ["Paid"] = bill.Sum(l => l.Paid),
                        ["LinesJson"] = Serialize(bill)
                    });
                if (next == 3) await db.FinanceEventAsync(id, "confirm", side);
                return new { revision = key, status = next };
            }
            if (access == "approve" && req.Action == "reopen")
            {
                Check(status == 3 && reason.Length > 0, "请核对已确认状态并填写反确认原因");
                await db.FinanceEventAsync(id, "reopen", side, reason);
                return await Save(1, original, stored!);
            }
            if (access == "approve" && req.Action == "reject" || access == "edit" && req.Action == "withdraw")
            {
                Check(status == 2 && (req.Action == "withdraw" || reason.Length > 0), "请核对待审批状态和退回原因");
                return await Save(req.Action == "reject" ? 4 : 1, original, stored!);
            }
            var detail = access == "view" && req.Action == "detail";
            var approve = access == "approve" && req.Action == "approve" && status == 2;
            Check(detail || approve || (access == "edit" && status is 1 or 4 && req.Action is "preview" or "save" or "submit"), "确认状态或操作不正确");
            var input = detail || approve ? original : req.Input ?? throw new BusinessException("缺少计费参数");
            Check(input.Extras is { Count: <= 100 } && input.Quotes != null && input.Routes != null && input.Changes != null &&
                input.Extras.All(e => e != null) && input.Changes.Values.All(e => e != null), "计费参数无效");
            var sources = await db.SettlementSources(side, id, ct);
            var suppliers = side == "AP" ? await db.SettlementSuppliers() : new List<Row>();
            var quotes = new List<Row>();
            Result current;
            if (status == 3 || detail && status == 2) current = stored!;
            else
            {
                quotes = await db.SettlementQuotes(side, id);
                var rules = await db.SettlementRules(side, id);
                current = Calculate(side, order, sources["boxes"], sources["costs"], rules, quotes, sources["fees"], input);
                var codes = current.Lines.Select(l => l.Currency).Distinct().ToArray();
                if (codes.Length > 0 && codes.Except(await currencies.FindCodesAsync(codes), StringComparer.OrdinalIgnoreCase).Any())
                    current.Issues.Add("存在未登记币种，请核对币种代码");
                if (!eligible || sources["customer"].Count != 1) current.Issues.Add("订单状态或客户无效");
                if (side == "AP")
                {
                    foreach (var line in current.Lines.DistinctBy(l => (l.PartyId, l.FeeId)))
                    {
                        var fee = sources["fees"].Find(f => f.Number("Id") == line.FeeId);
                        var category = fee?.Text("SuppType");
                        if (!suppliers.Any(s => s.Number("Id") == line.PartyId) ||
                            !string.IsNullOrEmpty(category) && !await db.IsCostSupplierAsync(line.PartyId, category))
                            current.Issues.Add(line.Fee + "：供应商不可用或类别不匹配");
                    }
                }
            }
            var snapshot = Serialize(current);
            var version = Version(snapshot);
            if (detail || req.Action == "preview")
            {
                await Translate(suppliers, ct);
                await Translate(sources["fees"], ct);
                var profit = status == 3 && (await Rights(side == "AR" ? "AP" : "AR")).Contains("view")
                    ? await db.SettlementProfit(id) : new List<Row>();
                return new
                {
                    revision,
                    status,
                    input,
                    current,
                    stored,
                    version,
                    customerId = order.Number("CustomerId"),
                    priceDate = Convert.ToDateTime(order["OrderDate"]).ToString("yyyy-MM-dd"),
                    suppliers,
                    fees = sources["fees"],
                    profit,
                    quotes = quotes.Select(q => new
                    {
                        id = q.Number("Id"),
                        partyId = q.Number("PartyId"),
                        party = q.Text("Party"),
                        code = q.Text("BjCode"),
                        name = q.Text("BjName"),
                        sett = q.Text("SettType"),
                        currency = q.Text("Currency")
                    }),
                    history = history.Select(h => new
                    {
                        action = h.Text("Operation"),
                        reason = h.Text("Reason"),
                        by = h.Text("CreatorNic"),
                        time = DateTime.SpecifyKind((DateTime)h["CreateTime"]!, DateTimeKind.Utc)
                    })
                };
            }
            Check(eligible, "订单已取消或未审核");
            Check(approve ? snapshot == last!.Text("SnapshotJson") : req.Version == version,
                "计费数据已变化，请退回或重新计算并核对差异");
            Check(req.Action == "save" || current.Issues.Count == 0, "存在未处理的计费异常");
            return await Save(approve ? 3 : req.Action == "submit" ? 2 : 1, input, current);
        }, ct);

    async Task<object> Configure(string side, SettlementRequest req, CancellationToken ct)
    {
        if (req.Action == "rule")
        {
            var rule = (await db.SettlementRules(side, 0)).SingleOrDefault(r => r.Number("Id") == req.Id);
            Check(rule != null && rule.Number("Revision") == req.Revision, "规则已变化，请重新读取");
            Check(req.Basis is "off" or "bill" or "box" or "weight" or "volume" or "days" or "pickup" or "delivery" or "return", "计费依据无效");
            int? supplier = null;
            if (side == "AP" && req.Basis is not ("off" or "pickup" or "delivery" or "return"))
            {
                supplier = req.SupplierId;
                Check(supplier > 0 && (await db.SettlementSuppliers()).Any(s => s.Number("Id") == supplier) &&
                    (rule!.Text("SuppType") == "" || await db.IsCostSupplierAsync(supplier.Value, rule.Text("SuppType"))), "请选择符合类别的供应商");
            }
            return await db.Insert("tb_Finis_ChargeRule", new Row { ["Side"] = side, ["FeeItemXId"] = req.Id, ["Basis"] = req.Basis, ["SupplierId"] = supplier });
        }
        var quotes = await db.SettlementQuotes(side, 0);
        if (req.Action is "activate" or "disable")
        {
            var q = quotes.SingleOrDefault(r => r.Number("Id") == req.Id);
            Check(q != null && q.Text("VersionCode") == req.Version && q.Number("Revision") == req.Revision, "报价已变化，请重新核对");
            Check(req.Action == "disable" || Items(q!).Length > 0, "空报价不能生效");
            return await db.Insert("tb_Finis_QuoteReview", new Row
            {
                ["Side"] = side,
                ["BjInfoId"] = req.Id,
                ["VersionCode"] = req.Version,
                ["IsActive"] = req.Action == "activate"
            });
        }
        Check(req.Action == "config", "配置操作无效");
        var suppliers = side == "AP" ? await db.SettlementSuppliers() : new List<Row>();
        await Translate(suppliers, ct);
        foreach (var quote in quotes) quote["Items"] = JsonSerializer.Deserialize<JsonElement>(QuoteItemsJson(quote));
        return new { quotes, rules = await db.SettlementRules(side, 0), suppliers };
    }
}

