namespace LinkWin.Dtos.Base.Base;

public class ConsigneeNoDto
{
    public long Id { get; set; }
    public long ConsigneeId { get; set; }
    public string? ConsigneeName { get; set; }
    public long CustPortId { get; set; }
    public string? CustPortName { get; set; }
    public string AuthzNo { get; set; } = "";
    public DateTime BegDate { get; set; }
    public DateTime EndDate { get; set; }
    public int AuthzTypei { get; set; }
    public string AuthzTypes { get; set; } = "";
    public int AuthzExpi { get; set; }
    public string AuthzExps { get; set; } = "";
    public long? FormFileId { get; set; }
    public string? FileNameO { get; set; }
    public string? FileNameN { get; set; }
    public string? Remark { get; set; }
    public bool IsActived { get; set; }
    public DateTime CreateTime { get; set; }
}
