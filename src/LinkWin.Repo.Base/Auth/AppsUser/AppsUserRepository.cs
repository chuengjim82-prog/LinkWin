using LinkWin.Core.Dtos;
using LinkWin.Repository.Localization;
using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Auth;

public partial class AppsUserRepository : RepositoryBase<AppsUser, int>, IAppsUserRepository
{
    public AppsUserRepository(
        [FromKeyedServices(DbKeys.Base)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<AppsUser?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);
    public Task<int> InsertAsync(AppsUser entity) => Save(entity, true);
    public Task<int> UpdateAsync(AppsUser entity, AppsUser? before = null) => Save(entity, false);

    // 兼容旧接口。禁止重复授权，编辑备注时保持当前有效期。
    private async Task<int> Save(AppsUser entity, bool create)
    {
        using var unit = Fsql.CreateUnitOfWork();
        var tx = unit.GetOrBeginTransaction();
        await LanguageStore.LockAsync(tx, default, useCurrentDatabase: true);
        if (entity.AppsId is not int app || entity.UserId is not int uid ||
            !await Fsql.Select<AppsInfo>().WithTransaction(tx).AnyAsync(a => a.Id == app && !a.IsDeleted) ||
            !await Fsql.Select<User>().WithTransaction(tx).AnyAsync(u => u.Id == uid && !u.IsDeleted && !u.IsAdmin))
            throw new BusinessException("请选择有效应用和普通用户");
        var rows = await Fsql.Select<AppsUser>().WithTransaction(tx)
            .Where(a => a.AppsId == app && a.UserId == uid && !a.IsDeleted).ForUpdate().ToListAsync();
        if (create ? rows.Count != 0 : rows.Count != 1 || rows[0].Id != entity.Id)
            throw new BusinessException("授权重复或已变更，请使用应用授权页面维护");
        var changes = new List<(object? Before, object After)>();
        var row = rows.FirstOrDefault();
        await AccountAccess.SetGrant(Fsql, tx, Current, uid, app,
            new AppAccess(app, entity.IsAdmin, row?.BegDate, row?.EndDate), true, changes, entity);
        unit.Commit();
        foreach (var change in changes) AuditChanges.Record(change.Before, change.After);
        return create ? changes.Select(c => c.After).OfType<AppsUser>().Single().Id : 1;
    }

    public async Task<int> SoftDeleteAsync(int id)
    {
        using var unit = Fsql.CreateUnitOfWork();
        var tx = unit.GetOrBeginTransaction();
        await LanguageStore.LockAsync(tx, default, useCurrentDatabase: true);
        var row = await Fsql.Select<AppsUser>().WithTransaction(tx)
            .Where(a => a.Id == id && !a.IsDeleted).ForUpdate().FirstAsync();
        if (row == null) return 0;
        if (row.AppsId is not int app || row.UserId is not int uid)
            throw new BusinessException("应用授权数据不完整");
        var changes = new List<(object? Before, object After)>();
        await AccountAccess.SetGrant(Fsql, tx, Current, uid, app, null, true, changes);
        unit.Commit();
        foreach (var change in changes) AuditChanges.Record(change.Before, change.After);
        return 1;
    }

    public async Task<(long total, List<AppsUser> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where(x => (x.Remark != null && x.Remark.Contains(kw)));
        }
        var total = await select.CountAsync(ct);
        var items = await select.OrderByDescending(x => x.CreateTime).OrderByDescending(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }

}
