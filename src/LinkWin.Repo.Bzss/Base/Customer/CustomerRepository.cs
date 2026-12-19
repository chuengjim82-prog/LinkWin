using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial class CustomerRepository : RepositoryBase<Customer, int>, ICustomerRepository
{
    public CustomerRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<Customer?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);
    public Task<int> InsertAsync(Customer entity) => InsertEntityAsync(entity);
    public Task<int> UpdateAsync(Customer entity, Customer? before = null) => UpdateEntityAsync(entity, before);
    public Task<int> SoftDeleteAsync(int id) => SoftDeleteByIdAsync(id);

    public async Task<(long total, List<Customer> items)> PageAsync(int page, int size, string? keyword, int[]? ids = null, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        if (ids is { Length: > 0 }) select = select.Where(x => ids.Contains(x.Id));
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where(x =>
                (x.Code != null && x.Code.StartsWith(kw)) ||
                (x.NameEn != null && x.NameEn.Contains(kw)) ||
                (x.NameCn != null && x.NameCn.Contains(kw)) ||
                (x.CityName != null && x.CityName.Contains(kw)) ||
                (x.Contact != null && x.Contact.Contains(kw)) ||
                (x.Phone != null && x.Phone.Contains(kw)) ||
                (x.Email != null && x.Email.Contains(kw)) ||
                (x.Address != null && x.Address.Contains(kw)) ||
                (x.Remark != null && x.Remark.Contains(kw)));
        }
        var total = await select.CountAsync(ct);
        var items = await select.OrderByDescending(x => x.CreateTime).OrderByDescending(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }
}
