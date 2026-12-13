namespace LinkWin.Dtos.Base.Base;

public class ConsigneeNoCreateDto
{
    public long ConsigneeId { get; set; }
    public long CustPortId { get; set; }
    public string AuthzNo { get; set; } = "";
    public DateTime BegDate { get; set; }
    public DateTime EndDate { get; set; }
    public int AuthzTypei { get; set; }
    public int AuthzExpi { get; set; }
    public string? Remark { get; set; }
    public bool IsActived { get; set; }
}
