namespace LinkWin.Dtos.Base.Basc;

public class OptionKindCreateDto
{
    public int AppsId { get; set; }
    public string KindCode { get; set; } = "";
    public Dictionary<string, string?> Names { get; set; } = new();
    public int SortIndex { get; set; }
    public string? Remark { get; set; }
}
