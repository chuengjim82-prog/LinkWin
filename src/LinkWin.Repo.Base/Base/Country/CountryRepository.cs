using LinkWin.Repository.Localization;
using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Base.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Base;

public partial class CountryRepository : ReferenceRepository<Country>, ICountryRepository
{
    public CountryRepository(
        [FromKeyedServices(DbKeys.Base)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<Country?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);

    public async Task<(long total, List<Country> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where($"""
                ({DataNameStore.Public.Matches()} OR CHARINDEX(@kw,Code2)=1 OR CHARINDEX(@kw,Code3)=1 OR CHARINDEX(@kw,Currency)>0 OR CHARINDEX(@kw,Remark)>0)
                """, new { kw });
        }
        var total = await select.CountAsync(ct);
        var items = await select.OrderByDescending(x => x.CreateTime).OrderByDescending(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }
}
