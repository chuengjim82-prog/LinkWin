using System.Data.Common;
using FreeSql;
using LinkWin.Core.Dtos;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial class FeeItemXRepository : RepositoryBase<FeeItemX, int>, IFeeItemXRepository
{
    public FeeItemXRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    private ISelect<FeeItemX> VisibleLinks() => Repo.Select.Where(x => !x.IsDeleted &&
        Fsql.Select<FeeItem>().Any(fee => fee.Id == x.FeeItemId && !fee.IsDeleted));

    public Task<FeeItemX?> GetAsync(int id, CancellationToken ct = default) =>
        VisibleLinks().Where(x => x.Id == id).FirstAsync(ct)!;

    public async Task<T> RunAsync<T>(Func<DbTransaction, Task<T>> work)
    {
        using var unit = Fsql.CreateUnitOfWork();
        var result = await work(unit.GetOrBeginTransaction());
        unit.Commit();
        return result;
    }

    public async Task<FeeItemX?> LockAsync(int id, DbTransaction tx) =>
        await Fsql.Select<FeeItemX>().WithTransaction(tx)
            .Where(x => x.Id == id && !x.IsDeleted).ForUpdate().FirstAsync();

    public async Task<(Serv1Kind? Kind, Serv2Type? Type, Serv4Item? Service, List<FeeItem> Fees)> LockReferencesAsync(int kindId, int typeId, int serviceId, int[] feeIds, DbTransaction tx)
    {
        // 业务类型行锁也覆盖未指定子类（ServTypeId = 0）的查重与写入。
        var kind = await Fsql.Select<Serv1Kind>().WithTransaction(tx)
            .Where(x => x.Id == kindId && !x.IsDeleted).ForUpdate().FirstAsync();
        var type = typeId == 0 ? null : await Fsql.Select<Serv2Type>().WithTransaction(tx)
            .Where(x => x.Id == typeId && !x.IsDeleted).ForUpdate().FirstAsync();
        var service = serviceId == 0 ? null : await Fsql.Select<Serv4Item>().WithTransaction(tx)
            .Where(x => x.Id == serviceId && !x.IsDeleted).ForUpdate().FirstAsync();
        var fees = await Fsql.Select<FeeItem>().WithTransaction(tx)
            .Where(x => feeIds.Contains(x.Id) && !x.IsDeleted).OrderBy(x => x.Id).ForUpdate().ToListAsync();
        return (kind, type, service, fees);
    }

    public Task<bool> ExistsAsync(FeeItemX row, int[] feeIds, DbTransaction tx) =>
        Fsql.Select<FeeItemX>().WithTransaction(tx).AnyAsync(x => !x.IsDeleted &&
            x.Id != row.Id && x.ServKindId == row.ServKindId &&
            x.ServTypeId == row.ServTypeId && x.ServItemId == row.ServItemId && feeIds.Contains(x.FeeItemId));

    public async Task PersistAsync(FeeItemX row, DbTransaction tx)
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
        if (await Fsql.Update<FeeItemX>().WithTransaction(tx).SetSource(row)
            .Where(x => !x.IsDeleted).ExecuteAffrowsAsync() != 1)
            throw new BusinessException("关联已变更，请刷新后重试");
    }

    public Task<int> SoftDeleteAsync(int id) => SoftDeleteByIdAsync(id);

    public async Task<(long total, List<FeeItemX> items)> PageAsync(int page, int size, string? keyword, int? servKindId, int? servTypeId, long? servItemId = null, CancellationToken ct = default)
    {
        var select = VisibleLinks();
        if (servKindId is int kindId)
            select = select.Where(x => x.ServKindId == kindId);
        if (servTypeId is int id)
            select = select.Where(x => x.ServTypeId == id);
        if (servItemId is long serviceId)
            select = select.Where(x => x.ServItemId == serviceId);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where(x =>
                (x.Remark != null && x.Remark.Contains(kw)));
        }
        var total = await select.CountAsync(ct);
        var items = await select.OrderBy(x => x.SortIndex).OrderBy(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }
}
