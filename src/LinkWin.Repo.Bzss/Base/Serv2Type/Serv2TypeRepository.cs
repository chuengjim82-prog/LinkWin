using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;
using LinkWin.Repository.Localization;

namespace LinkWin.Repo.Bzss.Base;

public partial class Serv2TypeRepository : CatalogRepository<Serv2Type>, IServ2TypeRepository
{
    public Serv2TypeRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<Serv2Type?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);
    public async Task RequireUnusedAsync(int id, System.Data.Common.DbTransaction tx)
    {
        if (await Fsql.Select<FeeItemXs>().WithTransaction(tx).AnyAsync(s => !s.IsDeleted && s.ServTypeId == id &&
            Fsql.Select<FeeItemX>().Any(x => x.Id == s.FeeItemXId && !x.IsDeleted)))
            throw new LinkWin.Core.Dtos.BusinessException("业务子类已关联业务收支定义");
        if (await Fsql.Select<Serv4ItemAttn>().WithTransaction(tx).AnyAsync(x => !x.IsDeleted && x.ServTypeId == id))
            throw new LinkWin.Core.Dtos.BusinessException("业务子类已有服务附件配置");
        await RequireNoOrdersAsync(id, tx);
    }

    public async Task RequireNoOrdersAsync(int id, System.Data.Common.DbTransaction tx)
    {
        if (await Fsql.Select<LinkWin.Ent.Bzss.Order.OrderReference>().WithTransaction(tx)
            .AnyAsync(x => x.ServTypeId == id && (x.IsDeleted == null || x.IsDeleted == false)))
            throw new LinkWin.Core.Dtos.BusinessException("业务子类已有订单，无法删除、改编码、更换业务类型或明细类型");
    }

    public async Task<(long total, List<Serv2Type> items)> PageAsync(int page, int size, string? keyword, int? servKindId, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        if (servKindId is int id)
            select = select.Where(x => x.ServKindId == id);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where("(CHARINDEX(@kw,Code)=1 OR CHARINDEX(@kw,Remark)>0 OR "
                + DataNameStore.Bzss.Matches() + ")", new { kw });
        }
        var total = await select.CountAsync(ct);
        var items = await select.OrderBy(x => x.SortIndex).OrderBy(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }
}
