namespace LinkWin.Dtos.Bzss.FinsXs;

public class BjInfoDto
{
    public long Id { get; set; }
    public int Statusi { get; set; }
    public string Statuss { get; set; } = "";
    public string BjCode { get; set; } = "";
    public string BjName { get; set; } = "";
    public long XsBjTplId { get; set; }
    public long CustomerId { get; set; }
    public long ServKindId { get; set; }
    public long ServTypeId { get; set; }
    public string SettType { get; set; } = "";
    public string Currency { get; set; } = "";
    public DateTime QuoDate { get; set; }
    public DateTime BegDate { get; set; }
    public DateTime EndDate { get; set; }
    public string? Remark { get; set; }
    public bool IsDeleted { get; set; }
    public long CreatorId { get; set; }
    public string CreatorNic { get; set; } = "";
    public DateTime CreateTime { get; set; }
    public long? DeleterId { get; set; }
    public string? DeleterNic { get; set; }
    public DateTime? DeleteTime { get; set; }
}
