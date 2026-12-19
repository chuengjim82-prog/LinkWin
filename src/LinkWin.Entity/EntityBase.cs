using FreeSql.DataAnnotations;
using LinkWin.Core.Entities;

namespace LinkWin.Entity;

public abstract class EntityBase<TKey> : IEntity<TKey> where TKey : struct
{
    [Column(IsPrimary = true, IsIdentity = true)]
    public virtual TKey Id { get; set; }
}

public abstract class CreateDeleteFields<TKey, TTime> : EntityBase<TKey> where TKey : struct
{
    public bool IsDeleted { get; set; }
    public int CreatorId { get; set; }
    public string CreatorNic { get; set; } = "";
    public TTime CreateTime { get; set; } = default!;
    public int? DeleterId { get; set; }
    public string? DeleterNic { get; set; }
    public DateTime? DeleteTime { get; set; }
}

/// <summary>仅有创建和删除审计列的表。</summary>
public abstract class CreateDeleteEntity<TKey> : CreateDeleteFields<TKey, DateTime>, IAuditEntity<TKey> where TKey : struct
{
}

public abstract class AuditFields<TKey, TTime> : CreateDeleteFields<TKey, TTime>, IUpdateAudit where TKey : struct
{
    public int? UpdaterId { get; set; }
    public string? UpdaterNic { get; set; }
    public DateTime? UpdateTime { get; set; }
}

public abstract class AuditEntity<TKey> : AuditFields<TKey, DateTime>, IAuditEntity<TKey> where TKey : struct
{
}

/// <summary>历史记录允许创建时间为空，新增时仍由审计接口写入时间。</summary>
public abstract class NullableTimeAuditEntity<TKey> : AuditFields<TKey, DateTime?>, IAuditEntity<TKey> where TKey : struct
{
    DateTime IAuditEntity<TKey>.CreateTime
    {
        get => CreateTime.GetValueOrDefault();
        set => CreateTime = value;
    }
}

public abstract class AuditView<TKey> : AuditEntity<TKey> where TKey : struct
{
    [Column(IsPrimary = true, IsIdentity = false)]
    public override TKey Id { get; set; }
}
