using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Bzss.Base;

[Table(Name = "tb_Finis_FeeItemX")]
public class FeeItemX : AuditEntity<int>
{
    public int ServKindId { get; set; }
    public int ServTypeId { get; set; }
    public long ServItemId { get; set; }

    public int FeeItemId { get; set; }

    public byte SortIndex { get; set; }
    public string? Remark { get; set; }
}
