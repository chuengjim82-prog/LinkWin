namespace LinkWin.Dtos.Base.Basc;

public class OptionItemCreateDto
{
    public int KindId { get; set; }
    public string ItemCode { get; set; } = "";
    public Dictionary<string, string?> Names { get; set; } = new();
    public int SortIndex { get; set; }
    public string? Remark { get; set; }
}
