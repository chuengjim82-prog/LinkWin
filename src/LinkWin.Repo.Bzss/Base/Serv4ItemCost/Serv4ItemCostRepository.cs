using FreeSql;
using LinkWin.Core.Dtos;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial class Serv4ItemCostRepository : RepositoryBase<Serv4ItemCost, int>, IServ4ItemCostRepository
{
    public async Task<List<Serv4ItemCost>> InsertBatchAsync(int kindId, int serviceId, int payType, int[] feeIds, int? servStatusId = null)
    {
        using var unit = Fsql.CreateUnitOfWork();
        var tx = unit.GetOrBeginTransaction();
        await ServiceTemplateScope.RequireStatusAsync(Fsql, kindId, serviceId, servStatusId, tx);
        var sortByFee = await RequireFeesAsync(kindId, serviceId, feeIds, 0, tx);

        var now = DateTime.UtcNow;
        var rows = feeIds.Select(id => new Serv4ItemCost
        {
            ServKindId = kindId,
            ServItemId = serviceId,
            FeeItemId = id,
            SortIndex = sortByFee[id],
            PayType = payType,
            ServStatusId = servStatusId,
            CreatorId = Current.UserId,
            CreatorNic = Current.UserNic,
            CreateTime = now
        }).ToList();
        var inserted = await Fsql.Insert(rows).WithTransaction(tx).ExecuteInsertedAsync();
        if (inserted.Count != rows.Count)
            throw new BusinessException("费用未全部写入，请重试");
        unit.Commit();
        return inserted;
    }

    private async Task<Dictionary<int, byte>> RequireFeesAsync(int kindId, int serviceId, int[] feeIds, int exceptId,
        System.Data.Common.DbTransaction tx)
    {
        await ServiceTemplateScope.RequireServiceAsync(Fsql, kindId, serviceId, tx);

        var matches = await Fsql.Select<FeeItemXView>().WithTransaction(tx)
            .WithExistingFee(Fsql)
            .Where(x => !x.IsDeleted && x.ServKindId == kindId && x.ServItemId == serviceId
                && feeIds.Contains(x.FeeItemId))
            .ToListAsync(x => new { x.FeeItemId, x.SortIndex });
        // 与选择列表一致，取当前业务关联的排序；历史重复关联按最靠前的一条处理。
        var sortByFee = matches.GroupBy(x => x.FeeItemId).ToDictionary(g => g.Key, g => g.Min(x => x.SortIndex));
        if (sortByFee.Count != feeIds.Length)
            throw new BusinessException("所选费用已删除或不属于当前业务类型和基础服务，请重新选择");
        if (await Fsql.Select<Serv4ItemCost>().WithTransaction(tx)
            .AnyAsync(x => !x.IsDeleted && x.Id != exceptId && x.ServKindId == kindId
                && x.ServItemId == serviceId && feeIds.Contains(x.FeeItemId)))
            throw new BusinessException("当前基础服务已包含所选费用，请重新选择");
        return sortByFee;
    }

    public Serv4ItemCostRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<Serv4ItemCost?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);

    public async Task<int> InsertAsync(Serv4ItemCost entity)
    {
        using var unit = Fsql.CreateUnitOfWork();
        var tx = unit.GetOrBeginTransaction();
        await ServiceTemplateScope.RequireStatusAsync(Fsql, entity.ServKindId, entity.ServItemId, entity.ServStatusId, tx);
        await RequireFeesAsync(entity.ServKindId, entity.ServItemId, [entity.FeeItemId], 0, tx);
        var id = await InsertEntityAsync(entity, unit);
        unit.Commit();
        return id;
    }

    public async Task<int> UpdateAsync(Serv4ItemCost entity, Serv4ItemCost? before = null)
    {
        using var unit = Fsql.CreateUnitOfWork();
        var tx = unit.GetOrBeginTransaction();
        await ServiceTemplateScope.RequireStatusAsync(Fsql, entity.ServKindId, entity.ServItemId, entity.ServStatusId, tx);
        if (before == null || before.ServKindId != entity.ServKindId || before.ServItemId != entity.ServItemId
            || before.FeeItemId != entity.FeeItemId)
            await RequireFeesAsync(entity.ServKindId, entity.ServItemId, [entity.FeeItemId], entity.Id, tx);
        var count = await UpdateEntityAsync(entity, before, unit);
        unit.Commit();
        return count;
    }

    public Task<int> SoftDeleteAsync(int id) => SoftDeleteByIdAsync(id);

    public async Task<(long total, List<Serv4ItemCost> items)> PageAsync(int page, int size, string? keyword, int? servKindId, int? servItemId, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        if (servKindId is int kindId)
            select = select.Where(x => x.ServKindId == kindId);
        if (servItemId is int id)
            select = select.Where(x => x.ServItemId == id);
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
