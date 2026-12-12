using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Base.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Base;

public partial class CompanyRepository : RepositoryBase<Company>, ICompanyRepository
{
    public CompanyRepository(
        [FromKeyedServices(DbKeys.Base)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<Company?> GetAsync(long id) => GetByIdAsync(id);
    public Task<long> InsertAsync(Company entity) => InsertEntityAsync(entity);
    public Task<int> UpdateAsync(Company entity) => UpdateEntityAsync(entity);
    public Task<int> SoftDeleteAsync(long id) => SoftDeleteByIdAsync(id);

    public async Task<(long total, List<Company> items)> PageAsync(int page, int size, string? keyword)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where(x => (x.StatusS != null && x.StatusS.Contains(kw)) || (x.EnName != null && x.EnName.Contains(kw)) || (x.CnName != null && x.CnName.Contains(kw)) || (x.CrNumber != null && x.CrNumber.Contains(kw)) || (x.LegalMan != null && x.LegalMan.Contains(kw)) || (x.CityName != null && x.CityName.Contains(kw)) || (x.Address != null && x.Address.Contains(kw)) || (x.Phone != null && x.Phone.Contains(kw)) || (x.Email != null && x.Email.Contains(kw)) || (x.Remark != null && x.Remark.Contains(kw)) || (x.CreatorNic != null && x.CreatorNic.Contains(kw)) || (x.UpdaterNic != null && x.UpdaterNic.Contains(kw)) || (x.DeleterNic != null && x.DeleterNic.Contains(kw)));
        }
        var total = await select.CountAsync();
        var items = await select.Page(page, size).OrderByDescending(x => x.CreateTime).ToListAsync();
        return (total, items);
    }

}
