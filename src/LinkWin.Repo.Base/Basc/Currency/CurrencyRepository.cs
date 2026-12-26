using LinkWin.Repository.Localization;
using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Base.Basc;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Basc;

public partial class CurrencyRepository : DataNameRepository<Currency>, ICurrencyRepository
{
    public CurrencyRepository(
        [FromKeyedServices(DbKeys.Base)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser, DataNameStore.Public, "Basc.Currency", "币种") { }

    public Task<List<string>> FindCodesAsync(string[] codes) =>
        Repo.Select.Where(x => !x.IsDeleted && codes.Contains(x.Code.ToUpper())).ToListAsync(x => x.Code);

    public Task<Currency?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);

    public async Task<(long total, List<Currency> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where($"""
                ({DataNameStore.Public.Matches()} OR CHARINDEX(@kw,Code)=1 OR CHARINDEX(@kw,Symbol)>0 OR CHARINDEX(@kw,Remark)>0)
                """, new { kw });
        }
        var total = await select.CountAsync(ct);
        var items = await select.OrderByDescending(x => x.CreateTime).OrderByDescending(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }
}
