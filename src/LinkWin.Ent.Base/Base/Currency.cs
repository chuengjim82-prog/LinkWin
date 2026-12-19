using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Base.Base;

[Table(Name = "tb_Base_Currency")]
public class Currency : AuditEntity<int>
{
    public string Code { get; set; } = "";

    public string Name { get; set; } = "";

    public string Symbol { get; set; } = "";

    public string? Remark { get; set; }
}
