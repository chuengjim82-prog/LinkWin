namespace LinkWin.Dtos.Base.Basc;

public class CompanyDto
{
    public int Id { get; set; }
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
    public bool IsDeleted { get; set; }
    public int CreatorId { get; set; }
    public string CreatorNic { get; set; } = "";
    public DateTime CreateTime { get; set; }
    public int? UpdaterId { get; set; }
    public string? UpdaterNic { get; set; }
    public DateTime? UpdateTime { get; set; }
    public int? DeleterId { get; set; }
    public string? DeleterNic { get; set; }
    public DateTime? DeleteTime { get; set; }
}
