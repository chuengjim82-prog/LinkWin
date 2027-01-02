using FreeSql.DataAnnotations;

namespace LinkWin.Ent.Bzss.FinsXs;

[Table(Name = "tb_FinsXs_BjTplItem4Dlv")]
public class BjTplItem4Dlv : BjItem4DlvBase
{
    [Column(Name = "XsBjTplId")]
    public override int HeaderId { get; set; }

    [Column(Name = "XsBjItemId")]
    public override int ItemId { get; set; }
}
