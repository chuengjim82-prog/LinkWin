using FreeSql.DataAnnotations;

namespace LinkWin.Ent.Bzss.FinsXs;

[Table(Name = "tb_FinsXs_BjItem3Qty")]
public class BjItem3Qty : BjItem3QtyBase
{
    [Column(Name = "XsBjInfoId")]
    public override int HeaderId { get; set; }

    [Column(Name = "XsBjItemId")]
    public override int ItemId { get; set; }
}
