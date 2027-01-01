using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;
using LinkWin.Repository.Localization;

namespace LinkWin.Repo.Bzss.Base;

public partial class FeeItemXViewRepository : RepositoryBase<FeeItemXView, int>, IFeeItemXViewRepository
{
    public async Task<(long total, List<FeeItemView> items)> ChoicesAsync(int page, int size, CancellationToken ct)
    {
        var query = Fsql.Select<FeeItemView>().Where(x => !x.IsDeleted);
        var total = await query.CountAsync(ct);
        return (total, await query.OrderBy(x => x.SortIndex).OrderBy(x => x.Id).Page(page, size).ToListAsync(ct));
    }

    public FeeItemXViewRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<FeeItemXView?> GetAsync(int id, CancellationToken ct = default) =>
        Repo.Select.WithExistingFee(Fsql).Where(x => !x.IsDeleted && x.Id == id).FirstAsync(ct)!;

    public async Task<(long total, List<FeeItemXView> items)> PageAsync(int page, int size, string? keyword, int? servKindId, int? servTypeId, long? servItemId = null, CancellationToken ct = default, string? quoteSide = null, int? servNameId = null)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        if (quoteSide != null)
            select = select.ForQuote(Fsql, servKindId.GetValueOrDefault(), servTypeId.GetValueOrDefault(), servNameId.GetValueOrDefault(), quoteSide == "buy");
        else
        {
            select = select.WithExistingFee(Fsql);
            if (servKindId is int kindId)
                select = select.Where(x => x.ServKindId == kindId);
            if (servTypeId is int id)
                select = select.ForSubtype(Fsql, id);
        }
        if (servItemId is long serviceId)
            select = select.Where(x => x.ServItemId == serviceId);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where($"""
                (CHARINDEX(@kw,Remark)>0 OR CHARINDEX(@kw,SuppType)>0 OR CHARINDEX(@kw,ServItemCode)>0 OR CHARINDEX(@kw,ServKindCode)>0
                 OR {DataNameStore.Bzss.Matches(nameof(FeeItemXView.ServKindNameLtId))}
                 OR Id IN (SELECT xs.FeeItemXId FROM dbo.tb_Finis_FeeItemXs xs
                     JOIN dbo.tb_Base_Serv2Type t ON t.Id=xs.ServTypeId AND t.IsDeleted=0
                     WHERE xs.IsDeleted=0 AND (CHARINDEX(@kw,t.Code)>0 OR {DataNameStore.Bzss.Matches()}))
                 OR {DataNameStore.Bzss.Matches(nameof(FeeItemXView.ServItemNameLtId))}
                 OR {DataNameStore.Bzss.Matches(nameof(FeeItemXView.FeeItemNameLtId))}
                 OR {DataNameStore.Bzss.Matches(nameof(FeeItemXView.FeeUnitNameLtId))})
                """, new { kw });
        }
        var total = await select.CountAsync(ct);
        var items = await select.OrderBy(x => x.SortIndex).OrderBy(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }
}
