namespace LinkWin.Dtos.Bzss.Basc;

public class OptionItemCreateDto
{
    public long KindId { get; set; }
    public string ItemCode { get; set; } = "";
    public string ItemName { get; set; } = "";
    public int? SortIndex { get; set; }
    public string? Remark { get; set; }
}
