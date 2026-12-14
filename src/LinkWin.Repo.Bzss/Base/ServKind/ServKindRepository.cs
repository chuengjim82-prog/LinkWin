using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial class ServKindRepository : RepositoryBase<ServKind>, IServKindRepository
{
    public ServKindRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<ServKind?> GetAsync(long id) => GetByIdAsync(id);
    public Task<long> InsertAsync(ServKind entity) => InsertEntityAsync(entity);
    public Task<int> UpdateAsync(ServKind entity) => UpdateEntityAsync(entity);
    public Task<int> SoftDeleteAsync(long id) => SoftDeleteByIdAsync(id);

    public async Task<(long total, List<ServKind> items)> PageAsync(int page, int size, string? keyword)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where(x =>
                (x.Code != null && x.Code.Contains(kw)) ||
                (x.NameEn != null && x.NameEn.Contains(kw)) ||
                (x.NameCn != null && x.NameCn.Contains(kw)) ||
                (x.Remark != null && x.Remark.Contains(kw)) ||
                (x.CreatorNic != null && x.CreatorNic.Contains(kw)) ||
                (x.UpdaterNic != null && x.UpdaterNic.Contains(kw)) ||
                (x.DeleterNic != null && x.DeleterNic.Contains(kw)));
        }
        var total = await select.CountAsync();
        var items = await select.OrderBy(x => x.SortIndex).OrderBy(x => x.Id).Page(page, size).ToListAsync();
        return (total, items);
    }
}
