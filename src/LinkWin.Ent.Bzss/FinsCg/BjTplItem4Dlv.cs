using FreeSql.DataAnnotations;

namespace LinkWin.Ent.Bzss.FinsCg;

[Table(Name = "tb_FinsCg_BjTplItem4Dlv")]
public class BjTplItem4Dlv : BjItem4DlvBase
{
    [Column(Name = "CgBjTplId")]
    public override int HeaderId { get; set; }

    [Column(Name = "CgBjItemId")]
    public override int ItemId { get; set; }
}
