using FreeSql;
using LinkWin.Core.Dtos;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial class Serv4ItemCostRepository : RepositoryBase<Serv4ItemCost, int>, IServ4ItemCostRepository
{
    public async Task<List<Serv4ItemCost>> InsertBatchAsync(int kindId, int serviceId, int payType, int[] feeIds)
    {
        using var unit = Fsql.CreateUnitOfWork();
        var tx = unit.GetOrBeginTransaction();
        // 同一服务的批量新增串行查重，避免重复提交。
        var service = await Fsql.Select<Serv4Item>().WithTransaction(tx)
            .Where(x => x.Id == serviceId && x.ServKindId == kindId && !x.IsDeleted)
            .ForUpdate().FirstAsync();
        if (service == null)
            throw new BusinessException("基础服务不存在或业务类型已变更");

        var matches = await Fsql.Select<FeeItemXView>().WithTransaction(tx)
            .Where(x => !x.IsDeleted && x.ServKindId == kindId && x.ServItemId == serviceId
                && feeIds.Contains(x.FeeItemId))
            .ToListAsync(x => x.FeeItemId);
        if (matches.Distinct().Count() != feeIds.Length)
            throw new BusinessException("所选费用不属于当前业务类型和基础服务，请重新选择");
        if (await Fsql.Select<Serv4ItemCost>().WithTransaction(tx)
            .AnyAsync(x => !x.IsDeleted && x.ServItemId == serviceId && feeIds.Contains(x.FeeItemId)))
            throw new BusinessException("当前基础服务已包含所选费用，请重新选择");

        var now = DateTime.UtcNow;
        var rows = feeIds.Select(id => new Serv4ItemCost
        {
            ServItemId = serviceId,
            FeeItemId = id,
            PayType = payType,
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

    public Serv4ItemCostRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<Serv4ItemCost?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);
    public Task<int> InsertAsync(Serv4ItemCost entity) => InsertEntityAsync(entity);
    public Task<int> UpdateAsync(Serv4ItemCost entity, Serv4ItemCost? before = null) => UpdateEntityAsync(entity, before);
    public Task<int> SoftDeleteAsync(int id) => SoftDeleteByIdAsync(id);

    public async Task<(long total, List<Serv4ItemCost> items)> PageAsync(int page, int size, string? keyword, int? servItemId, CancellationToken ct = default)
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
        var items = await select.OrderBy(x => x.SortIndex).OrderBy(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }
}
