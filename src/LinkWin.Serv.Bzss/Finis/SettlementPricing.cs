using System.Text.Json;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Finis;
using LinkWin.Repo.Bzss.Order;

namespace LinkWin.Serv.Bzss.Finis;

public static class SettlementPricing
{
    public sealed record Tier(int Id, int BegQty, int EndQty, decimal Price);
    public sealed record Route(int Id, int DlvRouteId, int CityStationId, string RouteName, string? StationName, decimal Price);
    public sealed record Item(int Id, int FeeItemId, string FeeName, string Currency, string Unit, bool WithTax,
        decimal TaxRate, int RecMethod, int PriceMode, decimal Price, Tier[] Tiers, Route[] Routes);
    public sealed record Line(string Key, int FeeId, string Fee, string Subject, int PartyId, string Currency,
        decimal Qty, decimal Price, decimal Calculated, decimal Amount, decimal Paid, string Reason,
        int? QuoteId = null, string? Code = null, string? Version = null, Item? Item = null, int? RateId = null,
        int? CostId = null, int? ServiceId = null, decimal? Actual = null, string? Basis = null, decimal? RateQuantity = null);
    public sealed record Result(List<Line> Lines, List<string> Issues);

    public static decimal Round(decimal amount) => decimal.Round(amount, 2, MidpointRounding.AwayFromZero);

    public static (decimal Price, int? Rate)? Rate(Item item, decimal qty, int route)
    {
        if (item.RecMethod != 2) return null;
        if (item.PriceMode == 2) return (item.Price, null);
        if (item.PriceMode == 3)
        {
            var tiers = item.Tiers.Where(t => t.BegQty <= qty && qty <= t.EndQty).ToArray();
            if (tiers.Length == 1) return (tiers[0].Price, tiers[0].Id);
        }
        if (item.PriceMode == 4 && item.Routes.FirstOrDefault(r => r.Id == route) is { } selected)
            return (selected.Price, selected.Id);
        return null;
    }

    internal static string QuoteItemsJson(Row quote)
    {
        var json = quote.Text("Items");
        return string.IsNullOrWhiteSpace(json) ? "[]" : json;
    }

    public static Item[] Items(Row quote) => JsonSerializer.Deserialize<Item[]>(QuoteItemsJson(quote)) ?? [];

    public static Result Calculate(string side, Row order, List<Row> boxes, List<Row> costs, List<Row> rules,
        List<Row> quotes, List<Row> fees, SettlementInput input)
    {
        var ar = side == "AR";
        int customer = order.Number("CustomerId"), id = order.Number("Id");
        var lines = new List<Line>();
        var issues = new List<string>();
        var seen = new HashSet<(int, int, int, int)>();
        var covered = new HashSet<int>();

        void Add(Line line)
        {
            if (input.Changes.TryGetValue(line.Key, out var edit) && edit.Amount != line.Amount)
            {
                if (string.IsNullOrWhiteSpace(edit.Reason) || edit.Reason.Length > 500 || Round(edit.Amount) != edit.Amount ||
                    edit.Amount is < -999999999999999m or > 999999999999999m || (line.Paid > 0 && edit.Amount < line.Paid))
                    throw new BusinessException("调整金额或原因无效，确认金额不能低于已付金额");
                line = line with { Amount = edit.Amount, Reason = edit.Reason.Trim() };
            }
            lines.Add(line);
        }
        foreach (var rule in rules.Where(r => r.Text("Basis") != "off"))
        {
            var basis = rule.Text("Basis");
            var fee = rule.Number("FeeItemId");
            var name = rule.Text("FeeName");
            var bill = basis == "bill";
            if (basis == "delivery" && order.Number("NeedDelivery") == 0) continue;
            if (!bill && boxes.Count == 0) issues.Add(name + "：缺少货柜");
            int PartyFor(Row target) => ar ? customer : basis switch
            {
                "pickup" => target.Number("PickupSupplierId"),
                "delivery" => target.Number("DeliverySupplierId"),
                "return" => target.Number("ReturnSupplierId"),
                _ => rule.Number("SupplierId")
            };
            var counts = boxes.Where(b => (basis != "return" || b.Number("NeedReturn") != 0)
                && !costs.Any(c => c.Number("FeeItemId") == fee && c.Number("ObjType") == 2 &&
                    c.Number("ObjectId") == b.Number("Id") && c.Number("PayFeeType") is 1 or 2))
                .GroupBy(PartyFor).ToDictionary(g => g.Key, g => g.Count());
            foreach (var obj in bill ? new List<Row> { order } : boxes)
            {
                if (basis == "return" && obj.Number("NeedReturn") == 0) continue;
                var oid = obj.Number("Id");
                var subject = obj.Text(bill ? "OrderNo" : "ContainerNo");
                var label = subject + " · " + name;
                var key = $"r{rule.Number("Id")}-{oid}";
                var party = PartyFor(obj);
                var actual = costs.Where(c => c.Number("FeeItemId") == fee && c.Number("ObjType") == (bill ? 1 : 2)
                    && c.Number("ObjectId") == oid).ToList();
                // 客缴和代缴由实付记录决定。同对象的已登记采购成本不再重复生成应付。
                if (actual.Any(c => c.Number("PayFeeType") is 1 or 2)) continue;
                if (party <= 0)
                {
                    issues.Add(label + (basis == "delivery" ? "：缺少派送供应商，无法匹配采购报价" : "：缺少供应商"));
                    continue;
                }
                if (!seen.Add((fee, oid, bill ? 1 : 2, party))) { issues.Add(label + "：计费规则重复"); continue; }
                var match = actual.Where(c => c.Number("SupplierId") == party && c.Number("CostStatusi") == 3).ToList();
                if (!ar && actual.Any(c => c.Number("CostStatusi") == 3 && c.Number("SupplierId") != party))
                { issues.Add(label + "：已付款供应商与计费供应商不符"); continue; }
                if (!ar && match.Count > 1) continue; // 多次实付逐笔列示
                var paid = ar ? null : match.SingleOrDefault();
                var qty = basis switch
                {
                    "weight" => Convert.ToDecimal(obj.GetValueOrDefault("GrossWeight")),
                    "volume" => Convert.ToDecimal(obj.GetValueOrDefault("Volume")),
                    "days" => obj.GetValueOrDefault("StorageInTime") is DateTime start &&
                        obj.GetValueOrDefault("StorageOutTime") is DateTime end ? (decimal)Math.Ceiling((end - start).TotalDays) : 0,
                    _ => 1m
                };
                if (qty <= 0) { issues.Add(label + "：缺少计费数量"); continue; }
                if (basis == "pickup" && obj.GetValueOrDefault("PickedUpAt") == null ||
                    basis == "delivery" && obj.GetValueOrDefault("SignedTime") == null ||
                    basis == "return" && obj.GetValueOrDefault("ReturnedTime") == null) issues.Add(label + "：业务尚未完成");

                var selected = input.Quotes.GetValueOrDefault(party, ar ? order.Number("XsBjInfoId") : 0);
                var candidates = quotes.Where(q => q.Number("PartyId") == party && (selected == 0 || q.Number("Id") == selected))
                    .GroupBy(q => (q.Number("ServNameId") > 0 ? 2 : 0) + (q.Number("ServTypeId") > 0 ? 1 : 0))
                    .OrderByDescending(g => g.Key).FirstOrDefault()?.ToArray() ?? [];
                if (candidates.Length != 1) { issues.Add(label + (candidates.Length == 0 ? "：缺少有效报价" : "：请选择报价")); continue; }
                var quote = candidates[0];
                var items = Items(quote).Where(i => i.FeeItemId == fee).ToArray();
                if (items.Length != 1) { issues.Add(label + "：报价项目缺失或重复"); continue; }
                var item = items[0];
                var currency = string.IsNullOrWhiteSpace(item.Currency) ? quote.Text("Currency") : item.Currency;
                if (ar && item.RecMethod == 1)
                {
                    var receipts = actual.Where(c => c.Number("CostStatusi") == 3).ToList();
                    if (receipts.Count != 1) { issues.Add(label + "：实报记录缺失或重复"); continue; }
                    paid = receipts[0];
                }
                if (paid != null && paid.Text("Currency") != currency) { issues.Add(label + "：实付币种与报价不一致"); continue; }
                decimal? amount = paid == null ? null : Convert.ToDecimal(paid["Amount"]);
                // 数量阶梯按同一规则、同一结算对象的柜数取整档单价，逐柜保留费用来源。
                var rateQty = item.PriceMode == 3 && basis is "box" or "pickup" or "delivery" or "return"
                    ? counts.GetValueOrDefault(party) : qty;
                var rate = Rate(item, rateQty, input.Routes.GetValueOrDefault(key));
                if (item.RecMethod == 1 && paid == null) { issues.Add(label + "：缺少实报记录"); continue; }
                if (rate == null && item.RecMethod != 1) issues.Add(label + (item.PriceMode == 4 ? "：请选择路线" : "：未匹配阶梯价"));
                // 派送模板的零价只占位，不能据此生成可审批的柜费。
                if (basis == "delivery" && rate?.Price == 0)
                {
                    issues.Add(label + "：派送报价单价为零，请补充实际单价");
                    continue;
                }
                if (rate != null && Math.Abs(rate.Value.Price) > 999999999999999m / qty) throw new BusinessException("计算金额超出允许范围");
                var calculated = rate == null ? amount ?? 0 : Round(qty * rate.Value.Price);
                if (paid != null) covered.Add(paid.Number("Id"));
                Add(new(key, fee, name, subject, party, currency, item.RecMethod == 1 ? 1 : qty, rate?.Price ?? amount ?? 0, calculated, amount ?? calculated, ar ? 0 : amount ?? 0, "",
                    quote.Number("Id"), quote.Text("BjCode"), quote.Text("VersionCode"), item, rate?.Rate,
                    paid?.Number("Id"), rule.Number("ServItemId"), amount, basis, rateQty));
            }
        }
        foreach (var cost in costs)
        {
            var type = cost.Number("PayFeeType");
            var cid = cost.Number("Id");
            if (type == 2 || ar && type != 1 || covered.Contains(cid)) continue;
            if (cost.Number("CostStatusi") != 3)
            {
                if (cost.Number("IsRequired") == 1 || cost.Number("CostStatusi") != 0 || Convert.ToDecimal(cost["Amount"]) > 0)
                    issues.Add(cost.Text("FeeName") + "：缴费未完成");
                continue;
            }
            var obj = cost.Number("ObjType") == 1 ? order : boxes.FirstOrDefault(b => b.Number("Id") == cost.Number("ObjectId"));
            if (obj == null || obj.Number("Id") != cost.Number("ObjectId")) throw new BusinessException("缴费对象不属于本订单");
            var amount = Convert.ToDecimal(cost["Amount"]);
            Add(new($"c{cid}", cost.Number("FeeItemId"), cost.Text("FeeName"), obj.Text(obj == order ? "OrderNo" : "ContainerNo"),
                ar ? customer : cost.Number("SupplierId"), cost.Text("Currency"), 1, amount, amount, amount, ar ? 0 : amount, "",
                CostId: cid, Actual: amount, Basis: type == 1 ? "advance" : "cost"));
        }
        int index = 0;
        foreach (var extra in input.Extras)
        {
            var fee = fees.FirstOrDefault(f => f.Number("Id") == extra.FeeId);
            if (fee == null || ar && extra.PartyId != customer || extra.PartyId <= 0 ||
                string.IsNullOrWhiteSpace(extra.Reason) || extra.Reason.Length > 500 || extra.Amount == 0 ||
                extra.Amount is < -999999999999999m or > 999999999999999m || Round(extra.Amount) != extra.Amount ||
                extra.Currency is not { Length: 3 } || extra.Currency.Any(c => c is < 'A' or > 'Z'))
                throw new BusinessException("请检查新增费用的项目、结算对象、币种、金额和原因");
            if (lines.Any(l => l.PartyId == extra.PartyId && l.FeeId == extra.FeeId) ||
                costs.Any(c => c.Number("FeeItemId") == extra.FeeId && c.Number("PayFeeType") == 2))
                throw new BusinessException("该费用已存在或由客户自缴，请核对原费用");
            lines.Add(new($"e{index++}", extra.FeeId, fee.Text("NameLtCn"), order.Text("OrderNo"), extra.PartyId,
                extra.Currency, 1, extra.Amount, extra.Amount, extra.Amount, 0, extra.Reason, Basis: "manual"));
        }
        if (lines.Count == 0) issues.Add("没有可确认费用，请检查计费规则和订单缴费");
        if (input.Changes.Keys.Any(k => !lines.Any(l => l.Key == k))) issues.Add("调整来源已改变，请清除调整后重新计算");
        return new(lines, issues.Distinct().ToList());
    }
}


