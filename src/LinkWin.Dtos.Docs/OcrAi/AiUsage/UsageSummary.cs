namespace LinkWin.Dtos.Docs.OcrAi;

public sealed class UsageSummary
{
    public string Currency { get; set; } = "";
    public int Calls { get; set; }
    public int Successes { get; set; }
    public int Unpriced { get; set; }
    public long? Tokens { get; set; }
    public decimal? Amount { get; set; }
}
