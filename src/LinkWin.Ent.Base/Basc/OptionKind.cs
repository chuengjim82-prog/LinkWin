using LinkWin.Core.Localization;
using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Base.Basc;

[Table(Name = "tb_Basc_OptionKind")]
public class OptionKind : AuditEntity<int>, IDataNameRow
{
    public int AppsId { get; set; }
    public string KindCode { get; set; } = "";

    public int NameLtId { get; set; }
    public string? NameLtCn { get; set; }

    public int SortIndex { get; set; }

    public string? Remark { get; set; }
}
