namespace LinkWin.Dtos.Base.Base;

public class CompanyUpdateDto
{
    public int StatusI { get; set; }
    public string StatusS { get; set; } = "";
    public string EnName { get; set; } = "";
    public string CnName { get; set; } = "";
    public string CrNumber { get; set; } = "";
    public string LegalMan { get; set; } = "";
    public DateTime RegDate { get; set; }
    public long CountryId { get; set; }
    public string CityName { get; set; } = "";
    public string Address { get; set; } = "";
    public string Phone { get; set; } = "";
    public string Email { get; set; } = "";
    public string? Remark { get; set; }
}
