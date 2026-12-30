using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Bzss.Base;

[Table(Name = "tb_Base_Serv4ItemCost")]
public class Serv4ItemCost : AuditEntity<int>
{
    public int ServKindId { get; set; }
    public int ServItemId { get; set; }

    public int FeeItemId { get; set; }

    public int SortIndex { get; set; }

    public int PayType { get; set; }
    public int? ServStatusId { get; set; }

    public bool IsNecessary { get; set; }

    public string? Remark { get; set; }
}
