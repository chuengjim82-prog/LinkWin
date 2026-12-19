namespace LinkWin.Dtos.Bzss.Basc;

public class OptionKindCreateDto
{
    public string KindCode { get; set; } = "";
    public Dictionary<string, string?> Names { get; set; } = new();
    public int SortIndex { get; set; }
    public string? Remark { get; set; }
}
