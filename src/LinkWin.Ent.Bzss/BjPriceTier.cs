using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Bzss;

public abstract class BjPriceTier : CreateDeleteEntity<int>
{
    public abstract int HeaderId { get; set; }
    public abstract int ItemId { get; set; }
    public int BegQty { get; set; }
    public int EndQty { get; set; }
    [Column(DbType = "decimal(18,3)")]
    public decimal Price { get; set; }
    public string? Remark { get; set; }
}
