using FreeSql;
using LinkWin.Core.Dtos;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial class ServicesRepository : RepositoryBase<Services, int>, IServicesRepository
{
    public ServicesRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<List<Services>> ActivePartsAsync(int productId, CancellationToken ct = default) =>
        Repo.Select.Where(x => x.ServNameId == productId && !x.IsDeleted && x.IsActived)
            .OrderBy(x => x.SortIndex).OrderBy(x => x.Id).ToListAsync(ct);

    public async Task<int> CountAvailableAsync(int kindId, int[] ids, CancellationToken ct = default) =>
        (int)await Fsql.Select<Serv4Item>()
            .Where(x => ids.Contains(x.Id) && x.ServKindId == kindId && x.IsActived && !x.IsDeleted)
            .CountAsync(ct);

    public Task<bool> HasConflictAsync(Services row) =>
        Repo.Select.AnyAsync(x => !x.IsDeleted && x.IsActived && x.Id != row.Id &&
            x.ServNameId == row.ServNameId && (x.ServItemId == row.ServItemId || x.SortIndex == row.SortIndex));

    public Task<Services?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);
    private async Task RequireUnused(int product)
    {
        if (await Fsql.Select<LinkWin.Ent.Bzss.Order.OrderReference>()
            .AnyAsync(x => x.ServNameId == product && (x.IsDeleted == null || x.IsDeleted == false)))
            throw new BusinessException("产品已有订单，变更组成请新建产品");
    }

    public async Task<int> InsertAsync(Services entity)
    {
        await RequireUnused(entity.ServNameId);
        return await InsertEntityAsync(entity);
    }

    public async Task<int> UpdateAsync(Services entity, Services? before = null)
    {
        if (before == null || before.SortIndex != entity.SortIndex || before.IsActived != entity.IsActived ||
            before.ServItemId != entity.ServItemId)
            await RequireUnused(entity.ServNameId);
        return await UpdateEntityAsync(entity, before);
    }

    public async Task<int> SoftDeleteAsync(int id)
    {
        var row = await GetAsync(id) ?? throw new BusinessException("组成不存在");
        await RequireUnused(row.ServNameId);
        return await SoftDeleteByIdAsync(id);
    }

    public async Task<(long total, List<Services> items)> PageAsync(int page, int size, string? keyword, int? itemId, int? nameId, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        if (itemId.HasValue) select = select.Where(x => x.ServItemId == itemId.Value);
        if (nameId.HasValue) select = select.Where(x => x.ServNameId == nameId.Value);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null) select = select.Where(x => x.Remark != null && x.Remark.Contains(kw));
        var total = await select.CountAsync(ct);
        var items = await select.OrderBy(x => x.SortIndex).OrderBy(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }
}
