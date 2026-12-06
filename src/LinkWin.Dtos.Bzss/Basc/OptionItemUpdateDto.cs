namespace LinkWin.Dtos.Bzss.Basc;

public class OptionItemUpdateDto
{
    public long TypeId { get; set; }
    public int ItemId { get; set; }
    public string ItemCode { get; set; } = "";
    public string ItemName { get; set; } = "";
    public int? SortIndex { get; set; }
    public string? Remark { get; set; }
}
