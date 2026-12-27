namespace LinkWin.Dtos.Base.Basc;

public class CompanyCreateDto
{
    public string Code { get; set; } = "";
    public string NameLc { get; set; } = "";
    public string NameEn { get; set; } = "";
    public string CrNumber { get; set; } = "";
    public string LegalName { get; set; } = "";
    public int CountryId { get; set; }
    public DateTime? RegDate { get; set; }
    public DateTime ExpDate { get; set; }
    public string? Remark { get; set; }
    public bool IsActived { get; set; }
}
