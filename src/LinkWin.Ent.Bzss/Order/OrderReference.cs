using FreeSql.DataAnnotations;

namespace LinkWin.Ent.Bzss.Order;

// Read-only projection used by catalog guards.
[Table(Name = "tb_Order_BaseInfo", DisableSyncStructure = true)]
public class OrderReference
{
    [Column(IsPrimary = true)]
    public long Id { get; set; }
    public long ServNameId { get; set; }
    public long? ServTypeId { get; set; }
    public bool IsDeleted { get; set; }
}
