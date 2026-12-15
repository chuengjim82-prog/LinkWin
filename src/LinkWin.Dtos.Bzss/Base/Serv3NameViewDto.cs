namespace LinkWin.Dtos.Bzss.Base;

public class Serv3NameViewDto
{
    public long Id { get; set; }
    public long ServKindId { get; set; }
    public string Code { get; set; } = "";
    public string NameEn { get; set; } = "";
    public string NameCn { get; set; } = "";
    public int SortIndex { get; set; }
    public bool IsSale { get; set; }
    public bool IsBuy { get; set; }
    public string? Remark { get; set; }
    public bool IsActived { get; set; }
    public bool IsDeleted { get; set; }
    public long CreatorId { get; set; }
    public string CreatorNic { get; set; } = "";
    public DateTime CreateTime { get; set; }
    public long? UpdaterId { get; set; }
    public string? UpdaterNic { get; set; }
    public DateTime? UpdateTime { get; set; }
    public long? DeleterId { get; set; }
    public string? DeleterNic { get; set; }
    public DateTime? DeleteTime { get; set; }
    public string ServKindCode { get; set; } = "";
    public string ServKindNameEn { get; set; } = "";
    public string ServKindNameCn { get; set; } = "";
    public int ServKindIndex { get; set; }
}
