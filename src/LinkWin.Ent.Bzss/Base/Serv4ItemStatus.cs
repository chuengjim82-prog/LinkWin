using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Bzss.Base;

[Table(Name = "tb_Base_Serv4ItemStatus")]
public class Serv4ItemStatus : AuditEntity<int>
{
    public int ServItemId { get; set; }

    public int DefStatusId { get; set; }

    public string? Remark { get; set; }
}
