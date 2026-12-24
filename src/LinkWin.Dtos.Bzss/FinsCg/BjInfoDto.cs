namespace LinkWin.Dtos.Bzss.FinsCg;

public class BjInfoDto
{
    public int Id { get; set; }
    public int Statusi { get; set; }
    public string Statuss => QuoteStatus.Label(Statusi);
    public string BjCode { get; set; } = "";
    public string BjName { get; set; } = "";
    public int CgBjTplId { get; set; }
    public int SupplierId { get; set; }
    public int ServKindId { get; set; }
    public int ServTypeId { get; set; }
    public int? ServNameId { get; set; }
    public string SettType { get; set; } = "";
    public string Currency { get; set; } = "";
    public DateTime QuoDate { get; set; }
    public DateTime BegDate { get; set; }
    public DateTime EndDate { get; set; }
    public string? Remark { get; set; }
    public bool IsDeleted { get; set; }
    public int CreatorId { get; set; }
    public string CreatorNic { get; set; } = "";
    public DateTime CreateTime { get; set; }
    public int? DeleterId { get; set; }
    public string? DeleterNic { get; set; }
    public DateTime? DeleteTime { get; set; }
}
