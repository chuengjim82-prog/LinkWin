namespace LinkWin.Dtos.Bzss.Base;

public class FeeItemXDto
{
    public int Id { get; set; }
    public int ServKindId { get; set; }
    public bool IsCommon { get; set; } = true;
    public int[] ServTypeIds { get; set; } = [];
    public long ServItemId { get; set; }
    public int FeeItemId { get; set; }
    public byte SortIndex { get; set; }
    public string? Remark { get; set; }
    public bool IsDeleted { get; set; }
    public int CreatorId { get; set; }
    public string CreatorNic { get; set; } = "";
    public DateTime CreateTime { get; set; }
    public int? UpdaterId { get; set; }
    public string? UpdaterNic { get; set; }
    public DateTime? UpdateTime { get; set; }
    public int? DeleterId { get; set; }
    public string? DeleterNic { get; set; }
    public DateTime? DeleteTime { get; set; }
}
