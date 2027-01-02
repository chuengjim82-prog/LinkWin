using FreeSql.DataAnnotations;

namespace LinkWin.Ent.Bzss.FinsCg;

[Table(Name = "tb_FinsCg_BjItem4Dlv")]
public class BjItem4Dlv : BjItem4DlvBase
{
    [Column(Name = "CgBjInfoId")]
    public override int HeaderId { get; set; }

    [Column(Name = "CgBjItemId")]
    public override int ItemId { get; set; }
}
