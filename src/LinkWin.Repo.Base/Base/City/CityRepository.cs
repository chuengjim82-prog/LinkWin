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

    public Task<City?> GetAsync(long id) => GetByIdAsync(id);
    public Task<long> InsertAsync(City entity) => InsertEntityAsync(entity);
    public Task<int> UpdateAsync(City entity) => UpdateEntityAsync(entity);
    public Task<int> SoftDeleteAsync(long id) => SoftDeleteByIdAsync(id);

    public async Task<(long total, List<City> items)> PageAsync(int page, int size, string? keyword)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where(x =>
                (x.NameEn != null && x.NameEn.Contains(kw)) ||
                (x.NameLc != null && x.NameLc.Contains(kw)) ||
                (x.Remark != null && x.Remark.Contains(kw)) ||
                (x.CreatorNic != null && x.CreatorNic.Contains(kw)) ||
                (x.UpdaterNic != null && x.UpdaterNic.Contains(kw)) ||
                (x.DeleterNic != null && x.DeleterNic.Contains(kw)));
        }
        var total = await select.CountAsync();
        var items = await select.Page(page, size).OrderByDescending(x => x.CreateTime).ToListAsync();
        return (total, items);
    }
}
