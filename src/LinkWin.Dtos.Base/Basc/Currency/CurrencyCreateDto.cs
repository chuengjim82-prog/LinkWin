namespace LinkWin.Dtos.Base.Basc;

public class CurrencyCreateDto
{
    public Dictionary<string, string?> Names { get; set; } = new();
    public string Code { get; set; } = "";
    public string Symbol { get; set; } = "";
    public string? Remark { get; set; }
}
