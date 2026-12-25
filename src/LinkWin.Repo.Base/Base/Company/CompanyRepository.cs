using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Base.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Base;

public partial class CompanyRepository : RepositoryBase<Company, int>, ICompanyRepository
{
    private readonly CompanyScope _scope;

    public CompanyRepository(
        [FromKeyedServices(DbKeys.Base)] IFreeSql fsql,
        ICurrentUser currentUser, CompanyScope scope)
        : base(fsql, currentUser) => _scope = scope;

    public Task<Company?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);
    public Task<int> InsertAsync(Company entity) => InsertEntityAsync(entity);
    public Task<int> UpdateAsync(Company entity, Company? before = null) => UpdateEntityAsync(entity, before);
    public Task<int> SoftDeleteAsync(int id) => SoftDeleteByIdAsync(id);

    public async Task<(long total, List<Company> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        if (_scope.Ids is { } ids)
        {
            if (ids.Length == 0) return (0, []);
            select = select.Where(x => ids.Contains(x.Id));
        }
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where(x => (x.StatusS != null && x.StatusS.Contains(kw)) || (x.EnName != null && x.EnName.Contains(kw)) || (x.CnName != null && x.CnName.Contains(kw)) || (x.CrNumber != null && x.CrNumber.Contains(kw)) || (x.LegalMan != null && x.LegalMan.Contains(kw)) || (x.CityName != null && x.CityName.Contains(kw)) || (x.Address != null && x.Address.Contains(kw)) || (x.Phone != null && x.Phone.Contains(kw)) || (x.Email != null && x.Email.Contains(kw)) || (x.Remark != null && x.Remark.Contains(kw)));
        }
        var total = await select.CountAsync(ct);
        var items = await select.OrderByDescending(x => x.CreateTime).OrderByDescending(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }

}
