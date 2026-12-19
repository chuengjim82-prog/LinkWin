using System.Data.Common;
using FreeSql;
using LinkWin.Core.Dtos;
using LinkWin.Core.Localization;
using LinkWin.Repository.Localization;
using LinkWin.Ent.Base.Auth;
using LinkWin.Ent.Base.Basc;
using LinkWin.Repository;
using Microsoft.Extensions.DependencyInjection;

namespace LinkWin.Repo.Base.Basc;

public interface ILanguageRepository : IRepository
{
    Task<T> WriteAsync<T>(Func<Task<T>> action, CancellationToken ct);
    Task SaveAsync<T>(T row, T? before, CancellationToken ct) where T : LanguageRecord;
    Task<List<Language>> LanguagesAsync(CancellationToken ct, bool includeDeleted = false);
    Task<List<LangArea>> AreasAsync(CancellationToken ct);
    Task<List<AppsInfo>> AppsAsync(CancellationToken ct);
    Task<List<int>> TextAreaIdsAsync(CancellationToken ct);
    Task<bool> HasTextsAsync(int area, CancellationToken ct);
    Task<bool> InUseAsync(int language, CancellationToken ct);
    Task<List<LangTextItem>> ItemsAsync(int[] ids, CancellationToken ct);
    Task<(long Total, List<LangText> Rows)> PageAsync(int area, int? missing, PagedQuery query, CancellationToken ct);
}

public class LanguageRepository([FromKeyedServices(DbKeys.Base)] IFreeSql db, ICurrentUser user, ILanguageCache cache) : ILanguageRepository
{
    private DbTransaction? transaction;
    private readonly List<(object? Before, object After)> changes = new();

    // 写入量小，所有语言维护入口共用一个事务级锁，覆盖查重、树校验及主从表写入。
    public async Task<T> WriteAsync<T>(Func<Task<T>> action, CancellationToken ct)
    {
        using var unit = db.CreateUnitOfWork();
        transaction = unit.GetOrBeginTransaction();
        try
        {
            await LanguageStore.LockAsync(transaction, ct);
            var result = await action();
            unit.Commit();
            cache.Invalidate();
            foreach (var change in changes) AuditChanges.Record(change.Before, change.After);
            return result;
        }
        finally
        {
            transaction = null;
            changes.Clear();
        }
    }

    public async Task SaveAsync<T>(T row, T? before, CancellationToken ct) where T : LanguageRecord
    {
        if (transaction == null) throw new InvalidOperationException("需要语言维护事务");
        if (before == null)
        {
            row.CreatorId = user.UserId;
            row.CreatorNic = user.UserNic;
            row.CreateTime = DateTime.UtcNow;
            row.Id = checked((int)await db.Insert(row).WithTransaction(transaction).ExecuteIdentityAsync(ct));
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
            if (await db.Update<T>().WithTransaction(transaction).SetSource(row)
                .Where(x => !x.IsDeleted).ExecuteAffrowsAsync(ct) != 1)
                throw new BusinessException("记录已变更，请刷新后重试");
        }
        changes.Add((before, row));
    }

    private ISelect<T> Active<T>() where T : LanguageRecord =>
        db.Select<T>().WithTransaction(transaction).Where(x => !x.IsDeleted);

    public Task<List<Language>> LanguagesAsync(CancellationToken ct, bool includeDeleted = false) =>
        db.Select<Language>().WithTransaction(transaction).WhereIf(!includeDeleted, x => !x.IsDeleted)
            .OrderBy(x => x.SortIndex).OrderBy(x => x.Id).ToListAsync(ct);

    public Task<List<LangArea>> AreasAsync(CancellationToken ct) =>
        Active<LangArea>().OrderBy(x => x.SortIndex).OrderBy(x => x.Id).ToListAsync(ct);

    public Task<List<AppsInfo>> AppsAsync(CancellationToken ct) =>
        db.Select<AppsInfo>().WithTransaction(transaction).Where(x => !x.IsDeleted)
            .ToListAsync(x => new AppsInfo { Id = x.Id, AppsName = x.AppsName, AppsCode = x.AppsCode }, ct);

    public Task<List<int>> TextAreaIdsAsync(CancellationToken ct) =>
        Active<LangText>().Distinct().ToListAsync(x => x.AreaId, ct);

    public Task<bool> HasTextsAsync(int area, CancellationToken ct) =>
        Active<LangText>().AnyAsync(x => x.AreaId == area, ct);

    public async Task<bool> InUseAsync(int language, CancellationToken ct) =>
        await Active<LangTextItem>().AnyAsync(x => x.LanguageId == language, ct) ||
        await db.Select<User>().WithTransaction(transaction).Where("IsDeleted=0 AND [Language]=@language", new { language }).AnyAsync(ct);

    public Task<List<LangTextItem>> ItemsAsync(int[] ids, CancellationToken ct) =>
        Active<LangTextItem>().Where(x => ids.Contains(x.LangTextId)).ToListAsync(ct);

    public async Task<(long, List<LangText>)> PageAsync(int area, int? missing, PagedQuery query, CancellationToken ct)
    {
        var rows = Active<LangText>().Where(x => x.AreaId == area);
        var kw = KeywordQueryExtensions.Normalize(query.Keyword);
        if (kw != null)
            rows = rows.Where(x => x.TextCode.Contains(kw) || x.TextName.Contains(kw) || x.DefaultVal.Contains(kw)
                || db.Select<LangTextItem>().Any(i => i.LangTextId == x.Id && !i.IsDeleted && i.LangTextVal.Contains(kw)));
        if (missing is int lang)
            rows = rows.Where(x => !db.Select<LangTextItem>().Any(i => i.LangTextId == x.Id && !i.IsDeleted && i.LanguageId == lang));
        var total = await rows.CountAsync(ct);
        return (total, await rows.OrderBy(x => x.SortIndex).OrderBy(x => x.Id).Page(query.Page, query.Size).ToListAsync(ct));
    }
}
