namespace LinkWin.Dtos.Bzss.Basc;

public class OptionItemDto
{
    public long Id { get; set; }
    public long KindId { get; set; }
    public string ItemCode { get; set; } = "";
    public string? NameEn { get; set; }
    public string NameCn { get; set; } = "";
    public string? NameAr { get; set; }
    public int SortIndex { get; set; }
    public string? Remark { get; set; }
    public bool IsDeleted { get; set; }
    public long CreatorId { get; set; }
    public string CreatorNic { get; set; } = "";
    public DateTime? CreateTime { get; set; }
    public long? UpdaterId { get; set; }
    public string? UpdaterNic { get; set; }
    public DateTime? UpdateTime { get; set; }
    public long? DeleterId { get; set; }
    public string? DeleterNic { get; set; }
    public DateTime? DeleteTime { get; set; }
}
