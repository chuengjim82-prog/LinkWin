using LinkWin.Core.Localization;
using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Bzss.Base;

[Table(Name = "tb_Finis_FeeUnit")]
public class FeeUnit : AuditEntity<int>, IDataNameRow
{
    public int NameLtId { get; set; }
    public string? NameLtCn { get; set; }

    public int SortIndex { get; set; }

    public string? Remark { get; set; }

    public bool IsActived { get; set; }
}
