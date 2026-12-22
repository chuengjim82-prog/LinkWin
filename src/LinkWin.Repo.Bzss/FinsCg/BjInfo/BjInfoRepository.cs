using LinkWin.Dtos.Bzss;
using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.FinsCg;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.FinsCg;

public partial class BjInfoRepository : RepositoryBase<BjInfo, int>, IBjInfoRepository
{
    public BjInfoRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<BjInfo?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);
    public Task<int> InsertAsync(BjInfo entity) => InsertEntityAsync(entity);
    public Task<int> UpdateAsync(BjInfo entity, BjInfo? before = null) => UpdateEntityAsync(entity, before);
    public Task<int> SoftDeleteAsync(int id) => SoftDeleteByIdAsync(id);

    public async Task<(long total, List<BjInfo> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            var statuses = QuoteStatus.MatchingCodes(kw);
            select = select.Where(x => (x.BjCode != null && x.BjCode.StartsWith(kw)) || (x.BjName != null && x.BjName.Contains(kw)) || statuses.Contains(x.Statusi) || (x.SettType != null && x.SettType.Contains(kw)) || (x.Currency != null && x.Currency.Contains(kw)) || (x.Remark != null && x.Remark.Contains(kw)));
        }
        var total = await select.CountAsync(ct);
        var items = await select.OrderByDescending(x => x.CreateTime).OrderByDescending(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }
}
