using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Bzss.Base;

[Table(Name = "tb_Finis_FeeItemXs")]
public class FeeItemXs : AuditEntity<int>
{
    public int FeeItemXId { get; set; }
    public int ServTypeId { get; set; }
}
