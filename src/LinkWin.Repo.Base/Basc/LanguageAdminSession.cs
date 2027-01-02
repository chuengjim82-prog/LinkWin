using System.Data.Common;
using FreeSql;
using LinkWin.Core.Dtos;
using LinkWin.Core.Localization;
using LinkWin.Entity;
using LinkWin.Repository;
using LinkWin.Repository.Localization;

namespace LinkWin.Repo.Base.Basc;

/// <summary>语言和模块维护共用的事务。锁内读取快照，提交后刷新缓存并记录审计。</summary>
public sealed class LanguageAdminSession<TEntity> where TEntity : AuditEntity<int>
{
    private readonly IFreeSql db;
    private readonly ICurrentUser user;
    private readonly CancellationToken ct;
    private readonly List<(TEntity? Before, TEntity After)> changes = new();

    public DbTransaction Transaction { get; }
    public IReadOnlyList<TEntity> Items { get; }

    private LanguageAdminSession(IFreeSql db, ICurrentUser user, DbTransaction tx, List<TEntity> items, CancellationToken ct)
        => (this.db, this.user, Transaction, Items, this.ct) = (db, user, tx, items, ct);

    internal static async Task<int> RunAsync(IFreeSql db, ICurrentUser user, ILanguageCache cache,
        Func<LanguageAdminSession<TEntity>, Task<int>> action, CancellationToken ct, bool includeDeleted = false,
        System.Linq.Expressions.Expression<Func<TEntity, bool>>? scope = null)
    {
        using var unit = db.CreateUnitOfWork();
        var tx = unit.GetOrBeginTransaction();
        await LanguageStore.LockAsync(tx, ct, useCurrentDatabase: true);
        var query = db.Select<TEntity>().WithTransaction(tx).WhereIf(!includeDeleted, x => !x.IsDeleted);
        if (scope != null) query = query.Where(scope).ForUpdate();
        var items = await query.ToListAsync(ct);
        var session = new LanguageAdminSession<TEntity>(db, user, tx, items, ct);
        var result = await action(session);
        unit.Commit();
        cache.Invalidate();
        foreach (var (before, after) in session.changes) AuditChanges.Record(before, after);
        return result;
    }

    public async Task<int> SaveAsync(TEntity row, TEntity? before)
    {
        if (before == null)
        {
            row.CreatorId = user.UserId;
            row.CreatorNic = user.UserNic;
            row.CreateTime = DateTime.UtcNow;
            row.Id = checked((int)await db.Insert(row).WithTransaction(Transaction).ExecuteIdentityAsync(ct));
        }
        else
        {
            if (row.IsDeleted)
            {
                row.DeleterId = user.UserId;
                row.DeleterNic = user.UserNic;
                row.DeleteTime = DateTime.UtcNow;
            }
            else
            {
                row.UpdaterId = user.UserId;
                row.UpdaterNic = user.UserNic;
                row.UpdateTime = DateTime.UtcNow;
            }
            if (await db.Update<TEntity>().WithTransaction(Transaction).SetSource(row)
                .Where(x => !x.IsDeleted).ExecuteAffrowsAsync(ct) != 1)
                throw new BusinessException("记录已变更，请刷新后重试");
        }
        changes.Add((before, row));
        return row.Id;
    }
}
