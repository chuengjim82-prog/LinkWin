namespace LinkWin.Dtos.Bzss.Base;

public class ConsigneeCreateDto
{
    public bool FromBill { get; set; }
    public string Code { get; set; } = "";
    public string NameEn { get; set; } = "";
    public string NameLc { get; set; } = "";
    public int CountryId { get; set; }
    public string? CustRegNo { get; set; }
    public string? CustVatNo { get; set; }
    public string? Contact { get; set; }
    public string? Phone { get; set; }
    public string? Address { get; set; }
    public string? Remark { get; set; }
    public bool IsActived { get; set; }
}
