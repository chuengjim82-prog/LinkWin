using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Bzss.Base;

[Table(Name = "tb_Base_Services")]
public class Services : AuditEntity<int>
{
    public int ServItemId { get; set; }

    public int ServNameId { get; set; }

    public int? SortIndex { get; set; }

    public string? Remark { get; set; }

    public bool IsActived { get; set; }
}
