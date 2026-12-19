using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Bzss.FinsCg;

[Table(Name = "tb_FinsCg_BjItem")]
public class BjItem : CreateDeleteEntity<int>
{
    public int CgBjInfoId { get; set; }

    public int ServNameId { get; set; }

    public int FeeItemId { get; set; }

    public bool IsPayOn { get; set; }

    public int BegQty { get; set; }

    public int EndQty { get; set; }

    public decimal Price { get; set; }

    public decimal Currency { get; set; }

    public string Unit { get; set; } = "";

    public bool WithTax { get; set; }

    public decimal TaxRate { get; set; }

    public string? Remark { get; set; }
}
