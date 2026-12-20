using System.Data.Common;
using FreeSql;
using LinkWin.Core.Dtos;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial class Serv4ItemStatusRepository : RepositoryBase<Serv4ItemStatus, int>, IServ4ItemStatusRepository
{
    public Serv4ItemStatusRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<Serv4ItemStatus?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);
    public async Task<T> RunAsync<T>(Func<DbTransaction, Task<T>> work)
    {
        using var unit = Fsql.CreateUnitOfWork();
        var result = await work(unit.GetOrBeginTransaction());
        unit.Commit();
        return result;
    }

    public async Task<Serv4ItemStatus?> LockAsync(int id, DbTransaction tx) =>
        await Fsql.Select<Serv4ItemStatus>().WithTransaction(tx)
            .Where(x => x.Id == id && !x.IsDeleted).ForUpdate().FirstAsync();

    public Task<bool> ExistsAsync(Serv4ItemStatus row, DbTransaction tx) =>
        Fsql.Select<Serv4ItemStatus>().WithTransaction(tx).AnyAsync(x => !x.IsDeleted &&
            x.Id != row.Id && x.ServItemId == row.ServItemId && x.DefStatusId == row.DefStatusId);

    public async Task PersistAsync(Serv4ItemStatus row, DbTransaction tx)
    {
        if (row.Id == 0)
        {
            row.CreatorId = Current.UserId;
            row.CreatorNic = Current.UserNic;
            row.CreateTime = DateTime.UtcNow;
            row.Id = checked((int)await Fsql.Insert(row).WithTransaction(tx).ExecuteIdentityAsync());
            return;
        }
        row.UpdaterId = Current.UserId;
        row.UpdaterNic = Current.UserNic;
        row.UpdateTime = DateTime.UtcNow;
        if (await Fsql.Update<Serv4ItemStatus>().WithTransaction(tx).SetSource(row)
            .Where(x => !x.IsDeleted).ExecuteAffrowsAsync() != 1)
            throw new BusinessException("关联已变更，请刷新后重试");
    }

    public Task<int> SoftDeleteAsync(int id) => SoftDeleteByIdAsync(id);

    public async Task<(long total, List<Serv4ItemStatus> items)> PageAsync(int page, int size, string? keyword, int? servItemId, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        if (servItemId is int id)
            select = select.Where(x => x.ServItemId == id);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where(x =>
                (x.Remark != null && x.Remark.Contains(kw)));
        }
        var total = await select.CountAsync(ct);
        var items = await select.OrderBy(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }
}
