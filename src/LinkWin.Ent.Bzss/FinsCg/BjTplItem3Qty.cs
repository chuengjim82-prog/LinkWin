using FreeSql.DataAnnotations;

namespace LinkWin.Ent.Bzss.FinsCg;

[Table(Name = "tb_FinsCg_BjTplItem3Qty")]
public class BjTplItem3Qty : BjItem3QtyBase
{
    [Column(Name = "CgBjTplId")]
    public override int HeaderId { get; set; }

    [Column(Name = "CgBjItemId")]
    public override int ItemId { get; set; }
}
