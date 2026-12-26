namespace LinkWin.Dtos.Base.Basc;

public class CountryCreateDto
{
    public Dictionary<string, string?> Names { get; set; } = new();
    public string Code2 { get; set; } = "";
    public string Code3 { get; set; } = "";
    public int SortIndex { get; set; }
    public string? Remark { get; set; }
}
