using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Bzss.Basc;

[Table(Name = "tb_Basc_OptionKind")]
public class OptionKind : AuditEntity<int>
{
    public string KindCode { get; set; } = "";

    public int? NameLtId { get; set; }

    public int SortIndex { get; set; }

    public string? Remark { get; set; }
}
