namespace LinkWin.Dtos.Bzss.Base;

public class ConsigneeUpdateDto
{
    public string Code { get; set; } = "";
    public string NameEn { get; set; } = "";
    public string NameLc { get; set; } = "";
    public long CountryId { get; set; }
    public string? CustRegNo { get; set; }
    public string? CustVatNo { get; set; }
    public string? Contact { get; set; }
    public string? Phone { get; set; }
    public string? Address { get; set; }
    public string? Remark { get; set; }
    public bool IsActived { get; set; }
}
