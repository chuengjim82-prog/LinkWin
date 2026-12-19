namespace LinkWin.Core.Entities;

public interface IAuditEntity<TKey> : IEntity<TKey> where TKey : struct
{
    bool IsDeleted { get; set; }
    int CreatorId { get; set; }
    string CreatorNic { get; set; }
    DateTime CreateTime { get; set; }
    int? DeleterId { get; set; }
    string? DeleterNic { get; set; }
    DateTime? DeleteTime { get; set; }
}

public interface IUpdateAudit
{
    int? UpdaterId { get; set; }
    string? UpdaterNic { get; set; }
    DateTime? UpdateTime { get; set; }
}
