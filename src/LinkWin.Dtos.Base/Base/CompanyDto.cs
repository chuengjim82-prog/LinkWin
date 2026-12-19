namespace LinkWin.Dtos.Base.Base;

public class CompanyDto
{
    public int Id { get; set; }
    public int StatusI { get; set; }
    public string StatusS { get; set; } = "";
    public string EnName { get; set; } = "";
    public string CnName { get; set; } = "";
    public string CrNumber { get; set; } = "";
    public string LegalMan { get; set; } = "";
    public DateTime RegDate { get; set; }
    public int CountryId { get; set; }
    public string CityName { get; set; } = "";
    public string Address { get; set; } = "";
    public string Phone { get; set; } = "";
    public string Email { get; set; } = "";
    public string? Remark { get; set; }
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
