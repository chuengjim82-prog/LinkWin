using System.Data.Common;
using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Base.Basc;
using LinkWin.Repository;
using LinkWin.Repository.Localization;

namespace LinkWin.Repo.Base.Basc;

public partial class OptionItemRepository : DataNameRepository<OptionItem>, IOptionItemRepository
{
    public OptionItemRepository(
        [FromKeyedServices(DbKeys.Base)] IFreeSql fsql,
        ICurrentUser currentUser, OptionScope scope)
        : base(fsql, currentUser, DataNameStore.Public, "Basc.OptionItem", "选项项目")
    {
        _scope = scope;
    }

    private readonly OptionScope _scope;

    private ISelect<OptionItem> Visible()
    {
        var query = Repo.Select.Where(x => !x.IsDeleted);
        if (_scope.AppsId is int app)
            query = query.Where(x => Fsql.Select<OptionKind>().Any(k => k.Id == x.KindId && !k.IsDeleted && k.AppsId == app));
        return query;
    }

    public Task<OptionItem?> GetAsync(int id, CancellationToken ct = default) =>
        Visible().Where(x => x.Id == id).FirstAsync(ct)!;

    public override async Task<OptionItem> LockAsync(int id, DbTransaction tx)
    {
        var row = await base.LockAsync(id, tx);
        if (_scope.AppsId is int app)
        {
            var owner = await Fsql.Select<OptionKind>().WithTransaction(tx)
                .Where(k => k.Id == row.KindId && !k.IsDeleted && k.AppsId == app).ForUpdate().FirstAsync();
            if (owner == null) throw new BusinessException("无权管理该选项", ApiCodes.Forbidden);
        }
        return row;
    }


    public async Task<(long total, List<OptionItem> items)> PageAsync(int page, int size, string? keyword, int? kindId = null, CancellationToken ct = default)
    {
        var select = Visible();
        if (kindId is int id) select = select.Where(x => x.KindId == id);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where("(CHARINDEX(@kw,ItemCode)=1 OR CHARINDEX(@kw,Remark)>0 OR "
                + DataNameStore.Public.Matches() + ")", new { kw });
        }
        var total = await select.CountAsync(ct);
        // 按排序号升序。相同排序号再按编号稳定分页。
        var items = await select.OrderBy(x => x.SortIndex).OrderBy(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }

}
