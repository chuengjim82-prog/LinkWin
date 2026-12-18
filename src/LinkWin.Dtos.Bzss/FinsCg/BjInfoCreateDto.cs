namespace LinkWin.Dtos.Bzss.FinsCg;

public class BjInfoCreateDto
{
    public int Statusi { get; set; }
    public string Statuss { get; set; } = "";
    public string BjCode { get; set; } = "";
    public string BjName { get; set; } = "";
    public long CgBjTplId { get; set; }
    public long SupplierId { get; set; }
    public long ServKindId { get; set; }
    public long? ServTypeId { get; set; }
    public string SettType { get; set; } = "";
    public string Currency { get; set; } = "";
    public DateTime QuoDate { get; set; }
    public DateTime BegDate { get; set; }
    public DateTime EndDate { get; set; }
    public string? Remark { get; set; }
}
