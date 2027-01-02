using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Bzss;

public abstract class BjItemPriceBase : CreateDeleteEntity<int>
{
    public abstract int HeaderId { get; set; }
    public abstract int ItemId { get; set; }
    [Column(DbType = "decimal(18,3)")]
    public decimal Price { get; set; }
    public string? Remark { get; set; }
}
