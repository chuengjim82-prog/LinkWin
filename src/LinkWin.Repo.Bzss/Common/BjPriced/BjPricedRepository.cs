using System.Data.Common;
using FreeSql;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Bzss;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss;

public abstract class BjPricedRepository<T, TTier>(IFreeSql db, ICurrentUser user, Func<T, int> headerId)
    : RepositoryBase<T, int>(db, user)
    where T : BjPricedItem<TTier>, new()
    where TTier : BjPriceTier, new()
{
    protected async Task<T?> GetPricedAsync(int id, CancellationToken ct)
    {
        var row = await GetByIdAsync(id, ct);
        if (row != null) await LoadTiersAsync([row], ct);
        return row;
    }

    protected async Task LoadTiersAsync(List<T> rows, CancellationToken ct)
    {
        var ids = rows.Where(x => x.PriceMode == 3).Select(x => x.Id).ToArray();
        if (ids.Length == 0) return;
        var tiers = await Fsql.Select<TTier>().Where(x => !x.IsDeleted && ids.Contains(x.ItemId))
            .OrderBy(x => x.BegQty).ToListAsync(ct);
        var grouped = tiers.ToLookup(x => (x.HeaderId, x.ItemId));
        foreach (var row in rows) row.Tiers = grouped[(headerId(row), row.Id)].ToList();
    }

    protected async Task<List<T>> InsertPricedAsync(List<T> rows, int[] fees, bool purchase,
        Func<DbTransaction, Task<(int Kind, int Type, int? Product)>> lockHeader)
    {
        var byFee = rows.ToDictionary(row => row.FeeItemId);
        var inserted = await BjItemBatch.InsertAsync(Fsql, Current, rows, fees, purchase, lockHeader,
            async (tx, saved) =>
            {
                foreach (var row in saved)
                    row.Tiers = await InsertTiersAsync(tx, row, byFee[row.FeeItemId].Tiers);
            });
        foreach (var tier in inserted.SelectMany(x => x.Tiers)) AuditChanges.Record(null, tier);
        return inserted;
    }

    private async Task<List<TTier>> InsertTiersAsync(DbTransaction tx, T row, List<TTier> tiers)
    {
        if (tiers.Count == 0) return [];
        foreach (var tier in tiers)
        {
            tier.HeaderId = headerId(row);
            tier.ItemId = row.Id;
            tier.CreatorId = Current.UserId;
            tier.CreatorNic = Current.UserNic;
            tier.CreateTime = DateTime.UtcNow;
        }
        var added = await Fsql.Insert(tiers).WithTransaction(tx).ExecuteInsertedAsync();
        if (added.Count != tiers.Count) throw new BusinessException("阶梯价未完整保存");
        return added.OrderBy(x => x.BegQty).ToList();
    }

    public async Task<int> InsertAsync(T entity) => (await InsertBatchAsync([entity]))[0].Id;
    public abstract Task<List<T>> InsertBatchAsync(List<T> rows);

    public Task<int> UpdateAsync(T entity, T? before = null) => SaveAsync(entity.Id, entity);
    public Task<int> SoftDeleteAsync(int id) => SaveAsync(id, null);

    private async Task<int> SaveAsync(int id, T? row)
    {
        using var unit = Fsql.CreateUnitOfWork();
        var tx = unit.GetOrBeginTransaction();
        var original = await Fsql.Select<T>().WithTransaction(tx)
            .Where(x => x.Id == id && !x.IsDeleted).ForUpdate().FirstAsync();
        if (original == null) throw new BusinessException("报价明细不存在", ApiCodes.NotFound);
        var owner = headerId(original);
        var old = await Fsql.Select<TTier>().WithTransaction(tx)
            .Where(x => x.ItemId == id && x.HeaderId == owner && !x.IsDeleted)
            .OrderBy(x => x.BegQty).ToListAsync();
        var now = DateTime.UtcNow;
        var saved = row ?? (T)AuditChanges.Copy(original)!;
        if (row == null) MarkDeleted(saved, now);
        var count = await Fsql.Update<T>().WithTransaction(tx).SetSource(saved)
            .IgnoreColumns(x => new { x.CreatorId, x.CreatorNic, x.CreateTime })
            .Where(x => !x.IsDeleted).ExecuteAffrowsAsync();
        if (count != 1) throw new BusinessException("明细保存失败");

        // 普通行内修改保留已有阶梯记录及其审计信息。
        var next = row?.Tiers ?? [];
        var removed = new List<TTier>();
        var added = new List<TTier>();
        if (!old.Select(Values).SequenceEqual(next.Select(Values)))
        {
            foreach (var tier in old)
            {
                var deleted = (TTier)AuditChanges.Copy(tier)!;
                MarkDeleted(deleted, now);
                removed.Add(deleted);
            }
            if (removed.Count > 0)
                await Fsql.Update<TTier>().WithTransaction(tx).SetSource(removed)
                    .UpdateColumns(x => new { x.IsDeleted, x.DeleterId, x.DeleterNic, x.DeleteTime })
                    .ExecuteAffrowsAsync();
            added = await InsertTiersAsync(tx, saved, next);
        }
        unit.Commit();
        AuditChanges.Record(original, saved);
        for (var i = 0; i < removed.Count; i++) AuditChanges.Record(old[i], removed[i]);
        foreach (var tier in added) AuditChanges.Record(null, tier);
        return count;
    }

    private static (int, int, decimal, string?) Values(TTier t) => (t.BegQty, t.EndQty, t.Price, t.Remark);

    private void MarkDeleted(LinkWin.Core.Entities.IAuditEntity<int> row, DateTime now)
    {
        row.IsDeleted = true;
        row.DeleterId = Current.UserId;
        row.DeleterNic = Current.UserNic;
        row.DeleteTime = now;
    }
}
