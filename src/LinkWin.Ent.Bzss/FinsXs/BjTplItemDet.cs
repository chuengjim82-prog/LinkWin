using FreeSql.DataAnnotations;

namespace LinkWin.Ent.Bzss.FinsXs;

[Table(Name = "tb_FinsXs_BjTplItemDet")]
public class BjTplItemDet : BjPriceTier
{
    [Column(Name = "XsBjTplId")]
    public override int HeaderId { get; set; }

    [Column(Name = "XsBjItemId")]
    public override int ItemId { get; set; }
}
