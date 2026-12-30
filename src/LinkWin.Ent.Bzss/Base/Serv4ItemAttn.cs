using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Bzss.Base;

[Table(Name = "tb_Base_Serv4ItemAttn")]
public class Serv4ItemAttn : NullableTimeAuditEntity<int>
{
    public int ServKindId { get; set; }
    public int ServTypeId { get; set; }
    public int ServAttnId { get; set; }
    public int ServItemId { get; set; }
    public int? ServStatusId { get; set; }

    public int SortIndex { get; set; }

    public bool IsNeedful { get; set; } = true;

    public bool NeAudit { get; set; }
    public string? Remark { get; set; }
}
