using FreeSql.DataAnnotations;

namespace LinkWin.Ent.Bzss.FinsCg;

[Table(Name = "tb_FinsCg_BjItem3Qty")]
public class BjItem3Qty : BjItem3QtyBase
{
    [Column(Name = "CgBjInfoId")]
    public override int HeaderId { get; set; }

    [Column(Name = "CgBjItemId")]
    public override int ItemId { get; set; }
}
