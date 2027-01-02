using LinkWin.Dtos.Bzss.Finis;
using LinkWin.Repo.Bzss.Order;
using static LinkWin.Serv.Bzss.Finis.SettlementPricing;

namespace LinkWin.IntegrationTests;

public class SettlementTests
{
    static readonly Row Header = new() { ["Id"] = 1, ["CustomerId"] = 9, ["OrderNo"] = "TEST" };
    static readonly Row Fee = new() { ["Id"] = 4, ["NameLtCn"] = "Fee" };
    static Row Cost(int type) => new()
    {
        ["Id"] = 8,
        ["PayFeeType"] = type,
        ["CostStatusi"] = 3,
        ["SupplierId"] = 7,
        ["FeeItemId"] = 4,
        ["ObjType"] = 1,
        ["ObjectId"] = 1,
        ["Currency"] = "SAR",
        ["Amount"] = 100m
    };
    static readonly Row Rule = new() { ["Id"] = 2, ["FeeItemId"] = 4, ["Basis"] = "bill", ["SupplierId"] = 7 };
    static Row Quote(int party) => new() { ["Id"] = 5, ["PartyId"] = party, ["Items"] = """
        [{"Id":6,"FeeItemId":4,"PriceMode":2,"RecMethod":2,"Price":95.125,"Currency":"SAR","Tiers":[],"Routes":[]}]
        """ };

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("[]")]
    public void EmptyQuoteHasNoItemsForApprovalOrPricing(string? json)
    {
        var quote = Quote(9);
        quote["Items"] = json;
        Assert.Empty(Items(quote));
    }

    [Fact]
    public void ReimbursedSalesUseActualCostWithoutRecordingCustomerPayment()
    {
        var q = Quote(9);
        q["Items"] = q.Text("Items").Replace("\"RecMethod\":2", "\"RecMethod\":1");
        var result = Calculate("AR", Header, [], [Cost(3)], [Rule], [q], [Fee], new());
        var line = Assert.Single(result.Lines);
        Assert.Equal(100m, line.Amount);
        Assert.Equal(0m, line.Paid);
        Assert.Equal(8, line.CostId);
    }

    [Fact]
    public void CannotReducePayableBelowPaid()
    {
        var input = new SettlementInput { Changes = { ["r2-1"] = new(95.13m, "quote") } };
        Assert.Throws<LinkWin.Core.Dtos.BusinessException>(() => Calculate("AP", Header, [], [Cost(3)], [Rule], [Quote(7)], [Fee], input));
    }

    [Fact]
    public void ContainerCountSetsTierForEachApplicableContainer()
    {
        var quote=Quote(9);
        quote["Items"]="""
            [{"Id":6,"FeeItemId":4,"PriceMode":3,"RecMethod":2,"Price":0,"Currency":"SAR",
              "Tiers":[{"Id":1,"BegQty":1,"EndQty":1,"Price":40},{"Id":2,"BegQty":2,"EndQty":5,"Price":30}],"Routes":[]}]
            """;
        var rule=new Row {["Id"]=3,["FeeItemId"]=4,["Basis"]="box"};
        var result=Calculate("AR",Header,[new Row {["Id"]=10},new Row {["Id"]=11}],[],[rule],[quote],[Fee],new());
        Assert.Empty(result.Issues);
        Assert.Equal(60m,result.Lines.Sum(l=>l.Amount));
        Assert.All(result.Lines,l=>Assert.Equal(2m,l.RateQuantity));
    }

    [Theory]
    [InlineData("AR", 1, 100, 0)]
    [InlineData("AP", 1, 100, 100)]
    [InlineData("AR", 2, 0, 0)]
    [InlineData("AP", 2, 0, 0)]
    [InlineData("AR", 3, 95.13, 0)]
    [InlineData("AP", 3, 100, 100)]
    public void NeverChargesTwice(string side, int type, decimal amount, decimal paid)
    {
        var result = Calculate(side, Header, [], [Cost(type)], [Rule], [Quote(side == "AR" ? 9 : 7)], [Fee], new());
        Assert.Equal(amount, result.Lines.Sum(x => x.Amount));
        Assert.Equal(paid, result.Lines.Sum(x => x.Paid));
        Assert.True(result.Lines.Count <= 1);
    }

    [Fact]
    public void TierAndRouteMustMatch()
    {
        var item = Items(Quote(9))[0] with { PriceMode = 3, Tiers = [new(1, 1, 10, 2), new(2, 11, 20, 1)] };
        Assert.Equal(2m, Rate(item, 10, 0)!.Value.Price);
        Assert.Equal(1m, Rate(item, 11, 0)!.Value.Price);
        Assert.Null(Rate(item, 21, 0));
        item = item with { PriceMode = 4, Routes = [new(24, 10, 0, "test", null, 123)] };
        Assert.Null(Rate(item, 1, 0));
        Assert.Equal(123m, Rate(item, 1, 24)!.Value.Price);
    }

    [Fact]
    public void AmbiguityAndDuplicateRulesBlockConfirmation()
    {
        var result = Calculate("AR", Header, [], [], [Rule, Rule], [Quote(9), Quote(9)], [Fee], new());
        Assert.Empty(result.Lines);
        Assert.Contains(result.Issues, x => x.Contains("选择报价"));
        Assert.Contains(result.Issues, x => x.Contains("重复"));
    }

    [Fact]
    public void StaleAdjustmentsCannotBeSubmitted()
    {
        var input = new SettlementInput { Changes = { ["missing"] = new(50, "test") } };
        var result = Calculate("AR", Header, [], [], [Rule], [Quote(9)], [Fee], input);
        Assert.NotEmpty(result.Issues);
    }
}


