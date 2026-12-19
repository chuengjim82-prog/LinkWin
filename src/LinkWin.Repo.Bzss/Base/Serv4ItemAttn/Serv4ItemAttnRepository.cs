using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial class Serv4ItemAttnRepository : RepositoryBase<Serv4ItemAttn, int>, IServ4ItemAttnRepository
{
    public Serv4ItemAttnRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<Serv4ItemAttn?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);
    public Task<int> InsertAsync(Serv4ItemAttn entity) => InsertEntityAsync(entity);
    public Task<int> UpdateAsync(Serv4ItemAttn entity, Serv4ItemAttn? before = null) => UpdateEntityAsync(entity, before);
    public Task<int> SoftDeleteAsync(int id) => SoftDeleteByIdAsync(id);

    public async Task<(long total, List<Serv4ItemAttn> items)> PageAsync(int page, int size, string? keyword, int? servItemId, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        if (servItemId is int id)
            select = select.Where(x => x.ServItemId == id);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where(x =>
                (x.FileNameEn != null && x.FileNameEn.Contains(kw)) ||
                (x.FileNameCn != null && x.FileNameCn.Contains(kw)) ||
                (x.AttnType != null && x.AttnType.Contains(kw)) ||
                (x.FileType != null && x.FileType.Contains(kw)) ||
                (x.Remark != null && x.Remark.Contains(kw)));
        }
        var total = await select.CountAsync(ct);
        var items = await select.OrderBy(x => x.SortIndex).OrderBy(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }
}
