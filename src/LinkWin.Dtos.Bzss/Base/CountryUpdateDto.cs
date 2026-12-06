namespace LinkWin.Dtos.Bzss.Base;

public class CountryUpdateDto
{
    public string Code2 { get; set; } = "";
    public string Code3 { get; set; } = "";
    public string CnName { get; set; } = "";
    public string EnName { get; set; } = "";
    public string Currency { get; set; } = "";
    public int TimeZone { get; set; }
    public string? Remark { get; set; }
}
