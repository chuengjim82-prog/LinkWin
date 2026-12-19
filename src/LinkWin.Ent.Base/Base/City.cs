using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Base.Base;

[Table(Name = "tb_Base_City")]
public class City : AuditEntity<int>
{
    public string NameEn { get; set; } = "";

    public string NameLc { get; set; } = "";

    public int CountryId { get; set; }

    public string? Remark { get; set; }
}
