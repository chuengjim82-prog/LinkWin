using FreeSql.DataAnnotations;

namespace LinkWin.Ent.Bzss.FinsXs;

[Table(Name = "tb_FinsXs_BjItemDet")]
public class BjItemDet : BjPriceTier
{
    [Column(Name = "XsBjInfoId")]
    public override int HeaderId { get; set; }

    [Column(Name = "XsBjItemId")]
    public override int ItemId { get; set; }
}
