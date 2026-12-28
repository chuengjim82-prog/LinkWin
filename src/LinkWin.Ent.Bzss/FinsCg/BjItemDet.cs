using FreeSql.DataAnnotations;

namespace LinkWin.Ent.Bzss.FinsCg;

[Table(Name = "tb_FinsCg_BjItemDet")]
public class BjItemDet : BjPriceTier
{
    [Column(Name = "CgBjInfoId")]
    public override int HeaderId { get; set; }

    [Column(Name = "CgBjItemId")]
    public override int ItemId { get; set; }
}
