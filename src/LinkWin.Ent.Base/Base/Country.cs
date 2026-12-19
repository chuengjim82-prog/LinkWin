using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Base.Base;

[Table(Name = "tb_Base_Country")]
public class Country : AuditEntity<int>
{
    public string Code2 { get; set; } = "";

    public string Code3 { get; set; } = "";

    public string CnName { get; set; } = "";

    public string EnName { get; set; } = "";

    public string Currency { get; set; } = "";

    public int TimeZone { get; set; }

    public string? Remark { get; set; }
}
