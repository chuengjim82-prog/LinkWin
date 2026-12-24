using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Bzss.FinsCg;

[Table(Name = "tb_FinsCg_BjTplInfo")]
public class BjTplInfo : AuditEntity<int>
{
    public string BjCode { get; set; } = "";

    public string BjName { get; set; } = "";

    public int ServKindId { get; set; }

    public int ServTypeId { get; set; }
    public int? ServNameId { get; set; }

    public string? Remark { get; set; }

    public bool IsActived { get; set; }
}
