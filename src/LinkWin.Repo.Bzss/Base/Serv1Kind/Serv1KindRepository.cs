using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial class Serv1KindRepository : RepositoryBase<Serv1Kind, int>, IServ1KindRepository
{
    public Serv1KindRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public async Task<bool> HasChildrenAsync(int id) =>
        await Fsql.Select<Serv2Type>().AnyAsync(x => !x.IsDeleted && x.ServKindId == id) ||
        await Fsql.Select<Serv3Name>().AnyAsync(x => !x.IsDeleted && x.ServKindId == id) ||
        await Fsql.Select<Serv4Item>().AnyAsync(x => !x.IsDeleted && x.ServKindId == id);

    public Task<Serv1Kind?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);
    public Task<int> InsertAsync(Serv1Kind entity) => InsertEntityAsync(entity);
    public Task<int> UpdateAsync(Serv1Kind entity, Serv1Kind? before = null) => UpdateEntityAsync(entity, before);
    public Task<int> SoftDeleteAsync(int id) => SoftDeleteByIdAsync(id);

    public async Task<(long total, List<Serv1Kind> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where(x =>
                (x.Code != null && x.Code.StartsWith(kw)) ||
                (x.NameEn != null && x.NameEn.Contains(kw)) ||
                (x.NameCn != null && x.NameCn.Contains(kw)) ||
                (x.Remark != null && x.Remark.Contains(kw)));
        }
        var total = await select.CountAsync(ct);
        var items = await select.OrderBy(x => x.SortIndex).OrderBy(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }
}
