using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial class ServTypeRepository : RepositoryBase<ServType>, IServTypeRepository
{
    public ServTypeRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<ServType?> GetAsync(long id) => GetByIdAsync(id);
    public Task<long> InsertAsync(ServType entity) => InsertEntityAsync(entity);
    public Task<int> UpdateAsync(ServType entity) => UpdateEntityAsync(entity);
    public Task<int> SoftDeleteAsync(long id) => SoftDeleteByIdAsync(id);

    public async Task<(long total, List<ServType> items)> PageAsync(int page, int size, string? keyword, long? kindId)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        if (kindId is long id)
            select = select.Where(x => x.KindId == id);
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
