using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Base.Basc;

[Table(Name = "tb_Basc_Company")]
public class Company : AuditEntity<int>
{
    public string Code { get; set; } = "";

    public string NameLc { get; set; } = "";

    public string NameEn { get; set; } = "";

    public string CrNumber { get; set; } = "";

    public string LegalName { get; set; } = "";

    public int CountryId { get; set; }

    [Column(DbType = "date")]
    public DateTime? RegDate { get; set; }

    [Column(DbType = "date")]
    public DateTime ExpDate { get; set; }

    public string? Remark { get; set; }

    public bool IsActived { get; set; }
}
