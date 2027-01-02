using FreeSql.DataAnnotations;

namespace LinkWin.Ent.Bzss.FinsCg;

[Table(Name = "tb_FinsCg_BjTplItem")]
public class BjTplItem : BjPricedItem<BjTplItem3Qty, BjTplItem4Dlv>
{
    public int CgBjTplId { get; set; }

    public string Currency { get; set; } = "";

    public string Unit { get; set; } = "";

    public bool WithTax { get; set; }

    [Column(DbType = "decimal(18,3)")]
    public decimal TaxRate { get; set; }

    public string? Remark { get; set; }
}
