namespace LinkWin.Dtos.Base.Base;

public class CurrencyCreateDto
{
    public Dictionary<string, string?>? Names { get; set; }
    public string Code { get; set; } = "";
    public string Name { get; set; } = "";
    public string Symbol { get; set; } = "";
    public string? Remark { get; set; }
}
