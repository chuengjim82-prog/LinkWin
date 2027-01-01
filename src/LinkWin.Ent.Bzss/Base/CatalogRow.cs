using LinkWin.Entity;

namespace LinkWin.Ent.Bzss.Base;

public abstract class CatalogRow : AuditEntity<int>
{
    public string Code { get; set; } = "";
    public int NameLtId { get; set; }
    public string? NameLtCn { get; set; }
}
