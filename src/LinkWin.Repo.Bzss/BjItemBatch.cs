using System.Data.Common;
using FreeSql;
using LinkWin.Core.Dtos;
using LinkWin.Core.Entities;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss;

internal static class BjItemBatch
{
    internal static async Task<List<T>> InsertAsync<T>(IFreeSql db, ICurrentUser user,
        List<T> rows, int productId, int[] fees, bool purchase,
        Func<DbTransaction, Task<(int Kind, int Type)>> lockHeader)
        where T : class, IAuditEntity<int>, new()
    {
        using var unit = db.CreateUnitOfWork();
        var tx = unit.GetOrBeginTransaction();
        var (kind, type) = await lockHeader(tx);
        var product = await db.Select<Serv3Name>().WithTransaction(tx)
            .Where(x => x.Id == productId && !x.IsDeleted && x.IsActived && x.ServKindId == kind)
            .ForUpdate().FirstAsync(x => new { x.IsBuy, x.IsSale });
        if (product == null || !(purchase ? product.IsBuy : product.IsSale))
            throw new BusinessException("产品服务不可用，请重新选择");
        var eligible = await db.Select<FeeItemXView>().WithTransaction(tx).ForQuote(kind, type, purchase)
            .Where(x => fees.Contains(x.FeeItemId)).ToListAsync(x => x.FeeItemId);
        if (fees.Except(eligible).Any())
            throw new BusinessException("费用项目已停用或不适用于当前业务和报价方向，请重新选择");

        foreach (var row in rows)
        {
            row.CreatorId = user.UserId;
            row.CreatorNic = user.UserNic;
            row.CreateTime = DateTime.UtcNow;
            row.IsDeleted = false;
        }
        var inserted = await db.Insert(rows).WithTransaction(tx).ExecuteInsertedAsync();
        if (inserted.Count != rows.Count) throw new BusinessException("明细未完整保存，请重试");
        unit.Commit();
        foreach (var row in inserted) AuditChanges.Record(null, row);
        return inserted;
    }
}
