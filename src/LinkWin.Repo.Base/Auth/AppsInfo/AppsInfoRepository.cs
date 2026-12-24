using System.Data.Common;
using LinkWin.Core.Dtos;
using LinkWin.Repository.Localization;
using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Auth;

public partial class AppsInfoRepository : RepositoryBase<AppsInfo, int>, IAppsInfoRepository
{
    public AppsInfoRepository(
        [FromKeyedServices(DbKeys.Base)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<AppsInfo?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);
    public async Task<AppsInfo?> GetByCodeAsync(string appsCode, CancellationToken ct = default)
    {
        AppsInfo? app = await Repo.Select.Where(x => !x.IsDeleted && x.AppsCode == appsCode).FirstAsync(ct);
        return app;
    }
    public async Task<AppsInfo> LockAsync(int id, DbTransaction tx) =>
        await Fsql.Select<AppsInfo>().WithTransaction(tx).Where(x => x.Id == id && !x.IsDeleted)
            .ForUpdate().FirstAsync() ?? throw new BusinessException("应用不存在或已删除，请刷新后重试", ApiCodes.NotFound);

    public async Task<int> NameAreaAsync(DbTransaction tx, AppsInfo row)
    {
        var area = await DataNameStore.Public.RequireAreaAsync(tx, "Auth.AppsInfo", row.Id == 0 ? null : row.NameLtId);
        if (row.Id != 0 && await Fsql.Select<AppsInfo>().WithTransaction(tx)
            .AnyAsync(x => x.Id != row.Id && !x.IsDeleted && x.NameLtId == row.NameLtId))
            throw new BusinessException("多个应用关联同一名称，请先修复关联");
        return area;
    }

    public async Task InsertAsync(AppsInfo row, DbTransaction tx)
    {
        row.CreatorId = Current.UserId;
        row.CreatorNic = Current.UserNic;
        row.CreateTime = DateTime.UtcNow;
        row.Id = checked((int)await Fsql.Insert(row).WithTransaction(tx).ExecuteIdentityAsync());
    }

    public async Task SaveAsync(AppsInfo row, DbTransaction tx, bool created = false)
    {
        if (row.IsDeleted)
        {
            row.DeleterId = Current.UserId;
            row.DeleterNic = Current.UserNic;
            row.DeleteTime = DateTime.UtcNow;
        }
        else if (!created)
        {
            row.UpdaterId = Current.UserId;
            row.UpdaterNic = Current.UserNic;
            row.UpdateTime = DateTime.UtcNow;
        }
        if (await Fsql.Update<AppsInfo>().WithTransaction(tx).SetSource(row)
            .Where(x => !x.IsDeleted).ExecuteAffrowsAsync() != 1)
            throw new BusinessException("应用已变更，请刷新后重试");
    }

    public async Task<(long total, List<AppsInfo> items)> PageAsync(int page, int size, string? keyword, bool all = false, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where("(CHARINDEX(@kw,AppsCode)=1 OR CHARINDEX(@kw,WebUrl)>0 OR CHARINDEX(@kw,Remark)>0 OR "
                + DataNameStore.Public.Matches() + ")", new { kw });
        }
        if (all)
        {
            var allItems = await select.OrderBy(x => x.SortIndex ?? 0).OrderBy(x => x.Id).ToListAsync(ct);
            return (allItems.Count, allItems);
        }
        var total = await select.CountAsync(ct);
        var items = await select.OrderBy(x => x.SortIndex ?? 0).OrderBy(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }

}
