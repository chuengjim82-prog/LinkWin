using LinkWin.Core.Localization;
using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Base.Basc;

[Table(Name = "tb_Basc_Country")]
public class Country : AuditEntity<int>, IDataNameRow
{
    public string Code2 { get; set; } = "";
    public string Code3 { get; set; } = "";

    public int NameLtId { get; set; }
    public string? NameLtCn { get; set; }

    public int SortIndex { get; set; }

    public string? Remark { get; set; }
}
