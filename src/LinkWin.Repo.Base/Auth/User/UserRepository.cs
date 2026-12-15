using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Auth;

public partial class UserRepository : RepositoryBase<User>, IUserRepository
{
    public UserRepository(
        [FromKeyedServices(DbKeys.Base)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<User?> GetAsync(long id) => GetByIdAsync(id);
    public Task<long> InsertAsync(User entity) => InsertEntityAsync(entity);
    public Task<int> UpdateAsync(User entity, User? before = null) => UpdateEntityAsync(entity, before);
    public Task<int> SoftDeleteAsync(long id) => SoftDeleteByIdAsync(id);

    public async Task<(long total, List<User> items)> PageAsync(int page, int size, string? keyword)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where(x => (x.UserName != null && x.UserName.Contains(kw)) || (x.NickName != null && x.NickName.Contains(kw)) || (x.Phone != null && x.Phone.Contains(kw)) || (x.Email != null && x.Email.Contains(kw)) || (x.Remark != null && x.Remark.Contains(kw)));
        }
        var total = await select.CountAsync();
        var items = await select.OrderByDescending(x => x.CreateTime).OrderByDescending(x => x.Id).Page(page, size).ToListAsync();
        return (total, items);
    }

}
