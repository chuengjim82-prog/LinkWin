using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Base.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Base;

public partial class ServAttnRepository : RepositoryBase<ServAttn>, IServAttnRepository
{
    public ServAttnRepository(
        [FromKeyedServices(DbKeys.Base)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<ServAttn?> GetAsync(long id) => GetByIdAsync(id);
    public Task<long> InsertAsync(ServAttn entity) => InsertEntityAsync(entity);
    public Task<int> UpdateAsync(ServAttn entity) => UpdateEntityAsync(entity);
    public Task<int> SoftDeleteAsync(long id) => SoftDeleteByIdAsync(id);

    public async Task<(long total, List<ServAttn> items)> PageAsync(int page, int size, string? keyword, long? servTypeId)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        if (servTypeId is long id)
            select = select.Where(x => x.ServTypeId == id);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where(x =>
                (x.FileNameEn != null && x.FileNameEn.Contains(kw)) ||
                (x.FileNameCn != null && x.FileNameCn.Contains(kw)) ||
                (x.AttnType != null && x.AttnType.Contains(kw)) ||
                (x.FileType != null && x.FileType.Contains(kw)) ||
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
