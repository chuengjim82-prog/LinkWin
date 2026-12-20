using LinkWin.Entity;

namespace LinkWin.Ent.Base.Base;

public abstract class ReferenceRow : AuditEntity<int>
{
    public int? NameLtId { get; set; }
}
