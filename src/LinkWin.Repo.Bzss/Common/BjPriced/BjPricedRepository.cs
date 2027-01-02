using System.Data.Common;
using FreeSql;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss;
using LinkWin.Ent.Bzss;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss;

public abstract class BjPricedRepository<T, TTier, TRoute>(IFreeSql db, ICurrentUser user, Func<T, int> headerId)
    : RepositoryBase<T, int>(db, user)
    where T : BjPricedItem<TTier, TRoute>, new()
    where TTier : BjItem3QtyBase, new()
    where TRoute : BjItem4DlvBase, new()
{
    protected async Task<T?> GetPricedAsync(int id, CancellationToken ct)
    {
        var row = await GetByIdAsync(id, ct);
        if (row != null) await LoadPricesAsync([row], ct);
        return row;
    }

    protected async Task LoadPricesAsync(List<T> rows, CancellationToken ct)
    {
        var routeIds = rows.Where(x => x.PriceMode == 4).Select(x => x.Id).ToArray();
        if (routeIds.Length > 0)
        {
            var routes = await Fsql.Select<TRoute>().Where(x => !x.IsDeleted && routeIds.Contains(x.ItemId))
                .OrderBy(x => x.Id).ToListAsync(ct);
            var byItem = routes.ToLookup(x => (x.HeaderId, x.ItemId));
            foreach (var row in rows) row.Routes = byItem[(headerId(row), row.Id)].ToList();
        }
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
                {
                    var input = byFee[row.FeeItemId];
                    row.Tiers = (await InsertPricesAsync(tx, row, input.Tiers)).OrderBy(x => x.BegQty).ToList();
                    row.Routes = await InsertRoutesAsync(tx, row, input.Routes);
                }
            });
        foreach (var tier in inserted.SelectMany(x => x.Tiers)) AuditChanges.Record(null, tier);
        foreach (var route in inserted.SelectMany(x => x.Routes)) AuditChanges.Record(null, route);
        return inserted;
    }

    private async Task<List<TRoute>> InsertRoutesAsync(DbTransaction tx, T row, List<TRoute> routes)
    {
        if (routes.Count == 0) return [];
        var pairs = System.Text.Json.JsonSerializer.Serialize(routes.Select(r => new { r.DlvRouteId, r.CityStationId }));
        var invalid = await Fsql.Ado.ExecuteScalarAsync(tx, """
            SELECT COUNT(*) FROM OPENJSON(@pairs) WITH (DlvRouteId int, CityStationId int) p
            WHERE NOT EXISTS (SELECT 1 FROM dbo.tb_Base_DlvRoute r WITH(HOLDLOCK)
                WHERE r.Id=p.DlvRouteId AND r.IsDeleted=0 AND r.IsActived=1)
            OR (p.CityStationId<>0 AND NOT EXISTS (
                SELECT 1 FROM dbo.tb_Base_DlvStation d WITH(HOLDLOCK)
                JOIN dbo.tb_Base_CityStation s WITH(HOLDLOCK) ON s.Id=d.CityStationId
                WHERE d.DlvRouteId=p.DlvRouteId AND d.CityStationId=p.CityStationId
                  AND d.IsDeleted=0 AND d.IsActived=1 AND s.IsDeleted=0 AND s.IsActived=1))
            """, new { pairs });
        if (Convert.ToInt32(invalid) != 0) throw new BusinessException(BjPricingMessages.Invalid);
        return (await InsertPricesAsync(tx, row, routes)).OrderBy(x => x.Id).ToList();
    }

    private async Task<List<TPrice>> InsertPricesAsync<TPrice>(DbTransaction tx, T row, List<TPrice> prices)
        where TPrice : BjItemPriceBase, new()
    {
        if (prices.Count == 0) return [];
        foreach (var price in prices)
        {
            price.HeaderId = headerId(row);
            price.ItemId = row.Id;
            price.CreatorId = Current.UserId;
            price.CreatorNic = Current.UserNic;
            price.CreateTime = DateTime.UtcNow;
        }
        var added = await Fsql.Insert(prices).WithTransaction(tx).ExecuteInsertedAsync();
        if (added.Count != prices.Count) throw new BusinessException(BjPricingMessages.Incomplete);
        return added;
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
        var routes = original.PriceMode == 4
            ? await Fsql.Select<TRoute>().WithTransaction(tx)
                .Where(x => x.ItemId == id && x.HeaderId == owner && !x.IsDeleted)
                .OrderBy(x => x.Id).ToListAsync()
            : new List<TRoute>();
        var now = DateTime.UtcNow;
        var saved = row ?? (T)AuditChanges.Copy(original)!;
        if (row == null) MarkDeleted(saved, now);
        var count = await Fsql.Update<T>().WithTransaction(tx).SetSource(saved)
            .IgnoreColumns(x => new { x.CreatorId, x.CreatorNic, x.CreateTime })
            .Where(x => !x.IsDeleted).ExecuteAffrowsAsync();
        if (count != 1) throw new BusinessException("明细保存失败");

        // 只替换有变化的子表，保留普通行内修改前的价格记录和审计信息。
        var auditTiers = await ReplaceAsync(tx, old, row?.Tiers ?? [],
            t => (t.BegQty, t.EndQty, t.Price, t.Remark), list => InsertPricesAsync(tx, saved, list), now);
        var auditRoutes = await ReplaceAsync(tx, routes, row?.Routes ?? [],
            r => (r.DlvRouteId, r.CityStationId, r.Price, r.Remark), list => InsertRoutesAsync(tx, saved, list), now);
        unit.Commit();
        AuditChanges.Record(original, saved);
        auditTiers();
        auditRoutes();
        return count;
    }

    private async Task<Action> ReplaceAsync<TPrice>(DbTransaction tx, List<TPrice> old, List<TPrice> next,
        Func<TPrice, (int, int, decimal, string?)> values, Func<List<TPrice>, Task<List<TPrice>>> insert,
        DateTime now) where TPrice : BjItemPriceBase, new()
    {
        if (old.Select(values).SequenceEqual(next.Select(values))) return () => { };
        var removed = old.Select(price => (TPrice)AuditChanges.Copy(price)!).ToList();
        foreach (var price in removed) MarkDeleted(price, now);
        if (removed.Count > 0)
            await Fsql.Update<TPrice>().WithTransaction(tx).SetSource(removed)
                .UpdateColumns(x => new { x.IsDeleted, x.DeleterId, x.DeleterNic, x.DeleteTime })
                .ExecuteAffrowsAsync();
        var added = await insert(next);
        return () =>
        {
            for (var i = 0; i < removed.Count; i++) AuditChanges.Record(old[i], removed[i]);
            foreach (var price in added) AuditChanges.Record(null, price);
        };
    }

    private void MarkDeleted(LinkWin.Core.Entities.IAuditEntity<int> row, DateTime now)
    {
        row.IsDeleted = true;
        row.DeleterId = Current.UserId;
        row.DeleterNic = Current.UserNic;
        row.DeleteTime = now;
    }
}
