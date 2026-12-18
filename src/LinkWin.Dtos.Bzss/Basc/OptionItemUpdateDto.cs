namespace LinkWin.Dtos.Bzss.Basc;

public class OptionItemUpdateDto
{
    public long KindId { get; set; }
    public string ItemCode { get; set; } = "";
    public string? NameEn { get; set; }
    public string NameCn { get; set; } = "";
    public string? NameAr { get; set; }
    public int SortIndex { get; set; }
    public string? Remark { get; set; }
}
