using LinkWin.Dtos.Bzss.Finis;
using LinkWin.Repo.Bzss.Order;
using LinkWin.Serv.Bzss.Finis;

namespace LinkWin.IntegrationTests;

public class DeliveryPriceTests
{
    private static SettlementPricing.Result Preview(string side, int? supplier, string? items)
    {
        Row order = new() { ["Id"] = 1, ["CustomerId"] = 10, ["NeedDelivery"] = true };
        Row rule = new() { ["Id"] = 1, ["FeeItemId"] = 25, ["FeeName"] = "运输费", ["Basis"] = "delivery" };
        var boxes = new[] { 1, 2 }.Select(i => new Row
        {
            ["Id"] = i, ["ContainerNo"] = $"BOX-{i}", ["DeliverySupplierId"] = supplier,
            ["SignedTime"] = DateTime.UnixEpoch
        }).ToList();
        List<Row> quotes = items == null ? [] :
            [new Row { ["Id"] = 2, ["PartyId"] = side == "AR" ? 10 : supplier, ["Items"] = items }];
        return SettlementPricing.Calculate(side, order, boxes, [], [rule], quotes, [], new SettlementInput());
    }

    [Theory]
    [InlineData("AR", null, null, "缺少有效报价")]
    [InlineData("AP", null, null, "缺少派送供应商")]
    [InlineData("AP", 4, null, "缺少有效报价")]
    [InlineData("AR", null, "[]", "报价项目缺失")]
    [InlineData("AP", 4, "[]", "报价项目缺失")]
    public void MissingPricesBlockEachBoxEvenAfterDelivery(string side, int? supplier, string? items, string issue)
    {
        var result = Preview(side, supplier, items);
        Assert.Empty(result.Lines);
        foreach (var box in new[] { "BOX-1", "BOX-2" })
            Assert.Contains(result.Issues, error => error.Contains(box) && error.Contains(issue));
    }

    [Theory]
    [InlineData("AR")]
    [InlineData("AP")]
    public void ZeroTemplateRateIsNotAConfirmedPrice(string side)
    {
        var result = Preview(side, 4, """
            [{"Id":1,"FeeItemId":25,"Unit":"柜","RecMethod":2,"PriceMode":2,"Price":0,"Tiers":[],"Routes":[]}]
            """);
        Assert.Empty(result.Lines);
        Assert.Equal(2, result.Issues.Count(x => x.Contains("单价为零")));
    }
}
