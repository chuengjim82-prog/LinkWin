using FreeSql.DataAnnotations;

namespace LinkWin.Ent.Bzss.FinsXs;

[Table(Name = "tb_FinsXs_BjTplItem3Qty")]
public class BjTplItem3Qty : BjItem3QtyBase
{
    [Column(Name = "XsBjTplId")]
    public override int HeaderId { get; set; }

    [Column(Name = "XsBjItemId")]
    public override int ItemId { get; set; }
}
