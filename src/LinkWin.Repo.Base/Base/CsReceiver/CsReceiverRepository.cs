using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Base.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Base;

public partial class CsReceiverRepository : RepositoryBase<CsReceiver>, ICsReceiverRepository
{
    public CsReceiverRepository(
        [FromKeyedServices(DbKeys.Base)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<CsReceiver?> GetAsync(long id) => GetByIdAsync(id);
    public Task<long> InsertAsync(CsReceiver entity)
    {
        // 表要求更新人编号非空，新增时先记成当前用户。
        entity.UpdaterId = Current.UserId;
        return InsertEntityAsync(entity);
    }
    public Task<int> UpdateAsync(CsReceiver entity) => UpdateEntityAsync(entity);
    public Task<int> SoftDeleteAsync(long id) => SoftDeleteByIdAsync(id);

    public async Task<(long total, List<CsReceiver> items)> PageAsync(int page, int size, string? keyword)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where(x =>
                (x.Contact != null && x.Contact.Contains(kw)) ||
                (x.Phone != null && x.Phone.Contains(kw)) ||
                (x.Address != null && x.Address.Contains(kw)) ||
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
