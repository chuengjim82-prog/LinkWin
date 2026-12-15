using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial class Serv2TypeRepository : RepositoryBase<Serv2Type>, IServ2TypeRepository
{
    public Serv2TypeRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<Serv2Type?> GetAsync(long id) => GetByIdAsync(id);
    public Task<long> InsertAsync(Serv2Type entity) => InsertEntityAsync(entity);
    public Task<int> UpdateAsync(Serv2Type entity, Serv2Type? before = null) => UpdateEntityAsync(entity, before);
    public Task<int> SoftDeleteAsync(long id) => SoftDeleteByIdAsync(id);

    public async Task<(long total, List<Serv2Type> items)> PageAsync(int page, int size, string? keyword, long? servKindId)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        if (servKindId is long id)
            select = select.Where(x => x.ServKindId == id);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where(x =>
                (x.Code != null && x.Code.StartsWith(kw)) ||
                (x.NameEn != null && x.NameEn.Contains(kw)) ||
                (x.NameCn != null && x.NameCn.Contains(kw)) ||
                (x.Remark != null && x.Remark.Contains(kw)));
        }
        var total = await select.CountAsync();
        var items = await select.OrderBy(x => x.SortIndex).OrderBy(x => x.Id).Page(page, size).ToListAsync();
        return (total, items);
    }
}
