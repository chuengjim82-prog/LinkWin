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

    public async Task<(FeeItemX? Row, List<FeeItemXs> Links)> LockAsync(int id, DbTransaction tx)
    {
        var row = await Fsql.Select<FeeItemX>().WithTransaction(tx)
            .Where(x => x.Id == id && !x.IsDeleted).ForUpdate().FirstAsync();
        if (row == null || row.IsCommon) return (row, []);
        var links = await Fsql.Select<FeeItemXs>().WithTransaction(tx)
            .Where(s => !s.IsDeleted && s.FeeItemXId == id).OrderBy(s => s.ServTypeId).ForUpdate().ToListAsync();
        return (row, links);
    }

    public async Task<(Serv1Kind? Kind, List<Serv2Type> Types, Serv4Item? Service, List<FeeItem> Fees)> LockReferencesAsync(int kindId, int[] typeIds, int serviceId, int[] feeIds, DbTransaction tx)
    {
        // 同一业务类型的收支项目跨子类和基础服务查重，持有业务类型行锁直到写入完成。
        var kind = await Fsql.Select<Serv1Kind>().WithTransaction(tx)
            .Where(x => x.Id == kindId && !x.IsDeleted).ForUpdate().FirstAsync();
        List<Serv2Type> types = typeIds.Length == 0 ? [] : await Fsql.Select<Serv2Type>().WithTransaction(tx)
            .Where(x => typeIds.Contains(x.Id) && !x.IsDeleted).OrderBy(x => x.Id).ForUpdate().ToListAsync();
        var service = serviceId == 0 ? null : await Fsql.Select<Serv4Item>().WithTransaction(tx)
            .Where(x => x.Id == serviceId && !x.IsDeleted).ForUpdate().FirstAsync();
        var fees = await Fsql.Select<FeeItem>().WithTransaction(tx)
            .Where(x => feeIds.Contains(x.Id) && !x.IsDeleted).OrderBy(x => x.Id).ForUpdate().ToListAsync();
        return (kind, types, service, fees);
    }

    public Task<bool> ExistsAsync(int servKindId, int[] feeIds, int excludeId, DbTransaction tx) =>
        Fsql.Select<FeeItemX>().WithTransaction(tx).AnyAsync(x => !x.IsDeleted &&
            x.Id != excludeId && x.ServKindId == servKindId && feeIds.Contains(x.FeeItemId));

    public async Task<Dictionary<int, int[]>> TypeIdsAsync(int[] ids, CancellationToken ct = default)
    {
        if (ids.Length == 0) return [];
        var rows = await Fsql.Select<FeeItemXs>().Where(s => !s.IsDeleted && ids.Contains(s.FeeItemXId))
            .OrderBy(s => s.ServTypeId).ToListAsync(ct);
        return rows.GroupBy(s => s.FeeItemXId).ToDictionary(g => g.Key, g => g.Select(s => s.ServTypeId).ToArray());
    }

    public async Task<Action> PersistAsync(FeeItemX row, List<FeeItemXs> previous, int[] typeIds, DbTransaction tx)
    {
        var now = DateTime.UtcNow;
        if (row.Id == 0)
        {
            row.CreatorId = Current.UserId;
            row.CreatorNic = Current.UserNic;
            row.CreateTime = now;
            row.Id = checked((int)await Fsql.Insert(row).WithTransaction(tx).ExecuteIdentityAsync());
        }
        else
        {
            row.UpdaterId = Current.UserId;
            row.UpdaterNic = Current.UserNic;
            row.UpdateTime = now;
            if (await Fsql.Update<FeeItemX>().WithTransaction(tx).SetSource(row)
                .Where(x => !x.IsDeleted).ExecuteAffrowsAsync() != 1)
                throw new BusinessException("关联已变更，请刷新后重试");
        }
        return await SaveTypesAsync(row.Id, previous, typeIds, now, tx);
    }

    // 主记录已锁定。未改变的关联保留原有审计信息，重新勾选生成新的关联。
    private async Task<Action> SaveTypesAsync(int id, List<FeeItemXs> previous, int[] typeIds, DateTime now, DbTransaction tx)
    {
        var selected = typeIds.ToHashSet();
        var removed = previous.Where(s => !selected.Remove(s.ServTypeId)).ToList();
        var snapshots = removed.Select(s => AuditChanges.CaptureBefore(s)).ToArray();
        foreach (var link in removed)
        {
            link.IsDeleted = true;
            link.DeleterId = Current.UserId;
            link.DeleterNic = Current.UserNic;
            link.DeleteTime = now;
        }
        if (removed.Count > 0)
        {
            var count = await Fsql.Update<FeeItemXs>().WithTransaction(tx).SetSource(removed)
                .UpdateColumns(s => new { s.IsDeleted, s.DeleterId, s.DeleterNic, s.DeleteTime })
                .Where(s => !s.IsDeleted).ExecuteAffrowsAsync();
            if (count != removed.Count) throw new BusinessException("关联已变更，请刷新后重试");
        }

        var added = selected.Select(typeId => new FeeItemXs
        {
            FeeItemXId = id, ServTypeId = typeId,
            CreatorId = Current.UserId, CreatorNic = Current.UserNic, CreateTime = now
        }).ToList();
        if (added.Count > 0)
            added = await Fsql.Insert(added).WithTransaction(tx).ExecuteInsertedAsync();

        return () =>
        {
            for (var i = 0; i < removed.Count; i++) AuditChanges.Record(snapshots[i], removed[i]);
            foreach (var link in added) AuditChanges.Record(null, link);
        };
    }

    public async Task<int> SoftDeleteAsync(int id)
    {
        using var unit = Fsql.CreateUnitOfWork();
        var tx = unit.GetOrBeginTransaction();
        var (row, links) = await LockAsync(id, tx);
        if (row == null) return 0;
        var before = AuditChanges.CaptureBefore(row);
        var now = DateTime.UtcNow;
        row.IsDeleted = true;
        row.DeleterId = Current.UserId;
        row.DeleterNic = Current.UserNic;
        row.DeleteTime = now;
        var count = await Fsql.Update<FeeItemX>().WithTransaction(tx).SetSource(row)
            .UpdateColumns(x => new { x.IsDeleted, x.DeleterId, x.DeleterNic, x.DeleteTime })
            .Where(x => !x.IsDeleted).ExecuteAffrowsAsync();
        if (count == 0) return 0;
        var audit = await SaveTypesAsync(id, links, [], now, tx);
        unit.Commit();
        AuditChanges.Record(before, row);
        audit();
        return count;
    }

    public async Task<(long total, List<FeeItemX> items)> PageAsync(int page, int size, string? keyword, int? servKindId, int? servTypeId, long? servItemId = null, CancellationToken ct = default)
    {
        var select = VisibleLinks();
        if (servKindId is int kindId)
            select = select.Where(x => x.ServKindId == kindId);
        if (servTypeId is int id)
            select = select.Where(x => x.IsCommon || Fsql.Select<FeeItemXs>().Any(s => !s.IsDeleted && s.FeeItemXId == x.Id && s.ServTypeId == id));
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
