namespace LinkWin.Dtos.Bzss.FinsXs;

public class BjInfoUpdateDto
{
    public int Statusi { get; set; }
    public string Statuss { get; set; } = "";
    public string BjCode { get; set; } = "";
    public string BjName { get; set; } = "";
    public int XsBjTplId { get; set; }
    public int CustomerId { get; set; }
    public int ServKindId { get; set; }
    public int? ServTypeId { get; set; }
    public string SettType { get; set; } = "";
    public string Currency { get; set; } = "";
    public DateTime QuoDate { get; set; }
    public DateTime BegDate { get; set; }
    public DateTime EndDate { get; set; }
    public string? Remark { get; set; }
}
