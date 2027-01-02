using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Bzss;

public abstract class BjPricedItem<TTier, TRoute> : CreateDeleteEntity<int>
    where TTier : BjItem3QtyBase
    where TRoute : BjItem4DlvBase
{
    public int FeeItemId { get; set; }
    public int RecMethod { get; set; }
    public int PriceMode { get; set; }
    [Column(DbType = "decimal(18,3)")]
    public decimal Price { get; set; }

    [Column(IsIgnore = true)]
    public List<TTier> Tiers { get; set; } = [];

    [Column(IsIgnore = true)]
    public List<TRoute> Routes { get; set; } = [];
}
