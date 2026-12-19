using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.FinsCg;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.FinsCg;

public partial class BjTplInfoRepository : RepositoryBase<BjTplInfo>, IBjTplInfoRepository
{
    public BjTplInfoRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<BjTplInfo?> GetAsync(long id, CancellationToken ct = default) => GetByIdAsync(id, ct);
    public Task<long> InsertAsync(BjTplInfo entity) => InsertEntityAsync(entity);
    public Task<int> UpdateAsync(BjTplInfo entity, BjTplInfo? before = null) => UpdateEntityAsync(entity, before);
    public Task<int> SoftDeleteAsync(long id) => SoftDeleteByIdAsync(id);

    public async Task<(long total, List<BjTplInfo> items)> PageAsync(int page, int size, string? keyword, BjTemplateFilter filter, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where(x => (x.BjCode != null && x.BjCode.StartsWith(kw)) || (x.BjName != null && x.BjName.Contains(kw)) || (x.Remark != null && x.Remark.Contains(kw)));
        }
        var codes = filter.Codes;
        if (codes.Length > 0) select = select.Where(x => codes.Contains(x.BjCode));
        if (KeywordQueryExtensions.Normalize(filter.Name) is string name)
            select = select.Where(x => x.BjName.Contains(name));
        if (filter.KindId is long kindId) select = select.Where(x => x.ServKindId == kindId);
        if (filter.ServTypeId is long typeId) select = select.Where(x => x.ServTypeId == typeId);
        if (filter.Active is bool active) select = select.Where(x => x.IsActived == active);
        if (KeywordQueryExtensions.Normalize(filter.Creator) is string creator)
            select = select.Where(x => x.CreatorNic.Contains(creator));
        if (KeywordQueryExtensions.Normalize(filter.Remark) is string remark)
            select = select.Where(x => x.Remark != null && x.Remark.Contains(remark));
        if (filter.From is DateTime from) select = select.Where(x => x.CreateTime >= from);
        if (filter.Before is DateTime before) select = select.Where(x => x.CreateTime < before);
        var total = await select.CountAsync(ct);
        var items = await select.OrderByDescending(x => x.CreateTime).OrderByDescending(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }

}
