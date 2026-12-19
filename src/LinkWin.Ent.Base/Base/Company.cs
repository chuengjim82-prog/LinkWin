using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Base.Base;

[Table(Name = "tb_Base_Company")]
public class Company : AuditEntity<int>
{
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
}
