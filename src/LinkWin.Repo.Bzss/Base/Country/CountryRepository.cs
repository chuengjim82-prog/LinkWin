using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Base.Abstractions;

namespace LinkWin.Repo.Bzss.Base;

public partial class CountryRepository : RepositoryBase<Country>, ICountryRepository
{
    public CountryRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<Country?> GetAsync(long id) => GetByIdAsync(id);
    public Task<long> InsertAsync(Country entity) => InsertEntityAsync(entity);
    public Task<int> UpdateAsync(Country entity) => UpdateEntityAsync(entity);
    public Task<int> SoftDeleteAsync(long id) => SoftDeleteByIdAsync(id);

    public async Task<(long total, List<Country> items)> PageAsync(int page, int size, string? keyword)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where(x => (x.Code2 != null && x.Code2.Contains(kw)) || (x.Code3 != null && x.Code3.Contains(kw)) || (x.CnName != null && x.CnName.Contains(kw)) || (x.EnName != null && x.EnName.Contains(kw)) || (x.Currency != null && x.Currency.Contains(kw)) || (x.Remark != null && x.Remark.Contains(kw)) || (x.CreatorNic != null && x.CreatorNic.Contains(kw)) || (x.UpdaterNic != null && x.UpdaterNic.Contains(kw)) || (x.DeleterNic != null && x.DeleterNic.Contains(kw)));
        }
        var total = await select.CountAsync();
        var items = await select.Page(page, size).OrderByDescending(x => x.CreateTime).ToListAsync();
        return (total, items);
    }

}
