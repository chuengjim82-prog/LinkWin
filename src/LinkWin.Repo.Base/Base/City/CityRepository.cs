using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Base.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Base;

public partial class CityRepository : RepositoryBase<City>, ICityRepository
{
    public CityRepository(
        [FromKeyedServices(DbKeys.Base)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<City?> GetAsync(long id, CancellationToken ct = default) => GetByIdAsync(id, ct);
    public Task<long> InsertAsync(City entity) => InsertEntityAsync(entity);
    public Task<int> UpdateAsync(City entity, City? before = null) => UpdateEntityAsync(entity, before);
    public Task<int> SoftDeleteAsync(long id) => SoftDeleteByIdAsync(id);

    public async Task<(long total, List<City> items)> PageAsync(int page, int size, string? keyword, long? countryId = null, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        if (countryId.HasValue) select = select.Where(x => x.CountryId == countryId.Value);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where(x =>
                (x.NameEn != null && x.NameEn.Contains(kw)) ||
                (x.NameLc != null && x.NameLc.Contains(kw)) ||
                (x.Remark != null && x.Remark.Contains(kw)));
        }
        var total = await select.CountAsync(ct);
        var items = await select.OrderByDescending(x => x.CreateTime).OrderByDescending(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }
}
