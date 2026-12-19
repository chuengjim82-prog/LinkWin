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
            select = select.Where(x =>
                (x.Code != null && x.Code.StartsWith(kw)) ||
                (x.NameEn != null && x.NameEn.Contains(kw)) ||
                (x.NameCn != null && x.NameCn.Contains(kw)) ||
                (x.NameLc != null && x.NameLc.Contains(kw)));
        }
        var total = await select.CountAsync(ct);
        var items = await select.OrderBy(x => x.Code).OrderBy(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }
}
