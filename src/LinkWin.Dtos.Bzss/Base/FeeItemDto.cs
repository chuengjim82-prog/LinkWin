namespace LinkWin.Dtos.Bzss.Base;

public class FeeItemDto
{
    public int Id { get; set; }
    public string NameEn { get; set; } = "";
    public string NameCn { get; set; } = "";
    public string NameAr { get; set; } = "";
    public int SortIndex { get; set; }
    public int FeeUnitId { get; set; }
    public string? SuppType { get; set; }
    public bool IsReimb { get; set; }
    public bool IsSale { get; set; }
    public bool IsBuy { get; set; }
    public string? Remark { get; set; }
    public bool IsActived { get; set; }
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
