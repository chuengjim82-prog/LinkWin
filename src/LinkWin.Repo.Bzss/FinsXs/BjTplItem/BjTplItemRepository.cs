using LinkWin.Repo.Bzss.Base;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Core.Dtos;
using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.FinsXs;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.FinsXs;

public partial class BjTplItemRepository : RepositoryBase<BjTplItem, int>, IBjTplItemRepository
{
    public BjTplItemRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<BjTplItem?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);
    public Task<bool> HasItemsAsync(int templateId) =>
        Repo.Select.AnyAsync(x => !x.IsDeleted && x.XsBjTplId == templateId);
    public Task<bool> AllowsFeeAsync(int kindId, int typeId, int productId, int feeId) =>
        Fsql.Select<FeeItemXView>().ForQuote(Fsql, kindId, typeId, productId, false).AnyAsync(x => x.FeeItemId == feeId);

    public Task<List<BjTplItem>> InsertBatchAsync(List<BjTplItem> rows) =>
        BjItemBatch.InsertAsync(Fsql, Current, rows,
            rows.Select(x => x.FeeItemId).ToArray(), false, async tx =>
            {
                var id = rows[0].XsBjTplId;
                var header = await Fsql.Select<BjTplInfo>().WithTransaction(tx)
                    .Where(x => x.Id == id && !x.IsDeleted).ForUpdate().FirstAsync()
                    ?? throw new BusinessException("报价主表不存在", ApiCodes.NotFound);
                return (header.ServKindId, header.ServTypeId, header.ServNameId);
            });

    public Task<int> InsertAsync(BjTplItem entity) => InsertEntityAsync(entity);
    public Task<int> UpdateAsync(BjTplItem entity, BjTplItem? before = null) => UpdateEntityAsync(entity, before);
    public Task<int> SoftDeleteAsync(int id) => SoftDeleteByIdAsync(id);

    public async Task<(long total, List<BjTplItem> items)> PageAsync(int page, int size, string? keyword, int? xsBjTplId = null, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        if (xsBjTplId is int templateId)
            select = select.Where(x => x.XsBjTplId == templateId);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where(x => (x.Unit != null && x.Unit.Contains(kw)) || (x.Remark != null && x.Remark.Contains(kw)));
        }
        var total = await select.CountAsync(ct);
        var items = await select.OrderByDescending(x => x.CreateTime).OrderByDescending(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }

}
