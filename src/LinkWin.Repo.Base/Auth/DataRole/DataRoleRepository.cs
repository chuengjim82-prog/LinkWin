using LinkWin.Repository.Localization;
using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Auth;

public partial class DataRoleRepository : RepositoryBase<DataRole, int>, IDataRoleRepository
{
    public DataRoleRepository(
        [FromKeyedServices(DbKeys.Base)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<DataRole?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);

    public async Task<(long total, List<DataRole> items)> PageAsync(int page, int size, string? keyword, bool all = false, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where("(CHARINDEX(@kw,RoleCode)=1 OR CHARINDEX(@kw,Remark)>0 OR "
                + DataNameStore.Public.Matches() + ")", new { kw });
        }
        if (all)
        {
            var allItems = await select.OrderBy(x => x.SortIndex).OrderBy(x => x.Id).ToListAsync(ct);
            return (allItems.Count, allItems);
        }
        var total = await select.CountAsync(ct);
        var items = await select.OrderByDescending(x => x.CreateTime).OrderByDescending(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }

}
