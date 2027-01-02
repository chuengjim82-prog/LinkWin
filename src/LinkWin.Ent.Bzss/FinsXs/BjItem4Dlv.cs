using FreeSql.DataAnnotations;

namespace LinkWin.Ent.Bzss.FinsXs;

[Table(Name = "tb_FinsXs_BjItem4Dlv")]
public class BjItem4Dlv : BjItem4DlvBase
{
    [Column(Name = "XsBjInfoId")]
    public override int HeaderId { get; set; }

    [Column(Name = "XsBjItemId")]
    public override int ItemId { get; set; }
}
