namespace LinkWin.Dtos.Base.Base;

public class CountryCreateDto
{
    public Dictionary<string, string?>? Names { get; set; }
    public string Code2 { get; set; } = "";
    public string Code3 { get; set; } = "";
    public string CnName { get; set; } = "";
    public string EnName { get; set; } = "";
    public string Currency { get; set; } = "";
    public int TimeZone { get; set; }
    public string? Remark { get; set; }
}
