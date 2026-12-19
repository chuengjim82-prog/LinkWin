using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial class Serv2TypeRepository : RepositoryBase<Serv2Type>, IServ2TypeRepository
{
    public Serv2TypeRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<Serv2Type?> GetAsync(long id, CancellationToken ct = default) => GetByIdAsync(id, ct);
    public Task<long> InsertAsync(Serv2Type entity) => InsertEntityAsync(entity);
    private async Task RequireUnused(long id)
    {
        if (await Fsql.Select<LinkWin.Ent.Bzss.Order.OrderReference>()
            .AnyAsync(x => x.ServTypeId == id && !x.IsDeleted))
            throw new LinkWin.Core.Dtos.BusinessException("子类型已有订单，无法删除、改编码或更换业务类型");
    }

    public async Task<int> UpdateAsync(Serv2Type entity, Serv2Type? before = null)
    {
        if (before == null || entity.Code != before.Code || entity.ServKindId != before.ServKindId)
            await RequireUnused(entity.Id);
        return await UpdateEntityAsync(entity, before);
    }

    public async Task<int> SoftDeleteAsync(long id)
    {
        await RequireUnused(id);
        return await SoftDeleteByIdAsync(id);
    }

    public async Task<(long total, List<Serv2Type> items)> PageAsync(int page, int size, string? keyword, long? servKindId, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        if (servKindId is long id)
            select = select.Where(x => x.ServKindId == id);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where(x =>
                (x.Code != null && x.Code.StartsWith(kw)) ||
                (x.NameEn != null && x.NameEn.Contains(kw)) ||
                (x.NameCn != null && x.NameCn.Contains(kw)) ||
                (x.Remark != null && x.Remark.Contains(kw)));
        }
        var total = await select.CountAsync(ct);
        var items = await select.OrderBy(x => x.SortIndex).OrderBy(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }
}
