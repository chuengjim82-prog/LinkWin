using LinkWin.Ent.Docs.OcrAi;
using LinkWin.Serv.Docs.Ai;

namespace LinkWin.Service.Tests;

public sealed class UsagePricingTests
{
    private static readonly AiModelPrice[] Tiers =
    [
        new() { MaxInputTokens = 262144, InputPrice = 3, OutputPrice = 30 },
        new() { MaxInputTokens = 32768, InputPrice = 1, OutputPrice = 10 },
        new() { MaxInputTokens = 131072, InputPrice = 1.5m, OutputPrice = 15 }
    ];

    [Theory]
    [InlineData(32768, 10)]
    [InlineData(32769, 15)]
    [InlineData(131072, 15)]
    [InlineData(131073, 30)]
    [InlineData(262144, 30)]
    public void UsesSingleTierForEntireRequest(int input, int outputPrice)
    {
        var row = new AiUsage { InputTokens = input, OutputTokens = 1000 };
        UsagePricing.Calculate(row, Tiers);
        Assert.Equal((decimal)outputPrice, row.OutputPrice);
        Assert.Equal(input * outputPrice / 10000000m, row.InputAmount);
        Assert.Equal(outputPrice / 1000m, row.OutputAmount);
    }

    [Fact]
    public void MissingUsageOrPriceIsNotFree()
    {
        foreach (var row in new[] { new AiUsage(), new AiUsage { InputTokens = 262145, OutputTokens = 0 } })
        {
            UsagePricing.Calculate(row, Tiers);
            Assert.Null(row.InputAmount);
            Assert.Null(row.OutputAmount);
        }
    }

    [Fact]
    public void ExampleCostsThirteenAndAHalfMilliYuan()
    {
        var row = new AiUsage { InputTokens = 3500, OutputTokens = 1000 };
        UsagePricing.Calculate(row, Tiers);
        Assert.Equal(0.0135m, row.InputAmount + row.OutputAmount);
    }
}
