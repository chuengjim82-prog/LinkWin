using FreeSql.DataAnnotations;

namespace LinkWin.Ent.Bzss.FinsXs;

[Table(Name = "tb_FinsXs_BjItem")]
public class BjItem : BjPricedItem<BjItem3Qty, BjItem4Dlv>
{
    public int XsBjInfoId { get; set; }

    public string Currency { get; set; } = "";

    public string Unit { get; set; } = "";

    public bool WithTax { get; set; }

    [Column(DbType = "decimal(18,3)")]
    public decimal TaxRate { get; set; }

    public string? Remark { get; set; }
}
