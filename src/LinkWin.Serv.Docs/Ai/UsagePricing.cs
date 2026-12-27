using LinkWin.Ent.Docs.OcrAi;

namespace LinkWin.Serv.Docs.Ai;

public static class UsagePricing
{
    public static void Calculate(AiUsage usage, IEnumerable<AiModelPrice> prices)
    {
        if (usage.InputTokens is not int input || input < 0) return;
        var tier = prices.Where(p => p.MaxInputTokens >= input).MinBy(p => p.MaxInputTokens);
        if (tier == null) return;
        usage.InputPrice = tier.InputPrice;
        usage.OutputPrice = tier.OutputPrice;
        usage.InputAmount = decimal.Round(input * tier.InputPrice / 1_000_000m, 8, MidpointRounding.AwayFromZero);
        if (usage.OutputTokens is int output && output >= 0)
            usage.OutputAmount = decimal.Round(output * tier.OutputPrice / 1_000_000m, 8, MidpointRounding.AwayFromZero);
    }
}
