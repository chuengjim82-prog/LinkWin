using LinkWin.Repository.Localization;
using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public class SuppCustPortRepository : ISuppCustPortRepository
{
    private readonly IFreeSql _db;

    public SuppCustPortRepository([FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql) => _db = fsql;

    public async Task<(long total, List<SuppCustPort> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default)
    {
        var select = _db.Select<SuppCustPort>().Where(x => x.IsActived);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where("(CHARINDEX(@kw, Code) = 1 OR CHARINDEX(@kw, NameLc) > 0 OR "
                + DataNameStore.Bzss.Matches() + ")", new { kw });
        }
        var total = await select.CountAsync(ct);
        var items = await select.OrderBy(x => x.Code).OrderBy(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }
}
