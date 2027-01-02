using LinkWin.Repo.Bzss.Base;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Core.Dtos;
using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.FinsXs;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.FinsXs;

public partial class BjTplItemRepository : BjPricedRepository<BjTplItem, BjTplItem3Qty, BjTplItem4Dlv>, IBjTplItemRepository
{
    public BjTplItemRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser, x => x.XsBjTplId) { }

    public Task<BjTplItem?> GetAsync(int id, CancellationToken ct = default) => GetPricedAsync(id, ct);
    public Task<bool> HasItemsAsync(int templateId) =>
        Repo.Select.AnyAsync(x => !x.IsDeleted && x.XsBjTplId == templateId);
    public Task<bool> AllowsFeeAsync(int kindId, int typeId, int productId, int feeId) =>
        Fsql.Select<FeeItemXView>().ForQuote(Fsql, kindId, typeId, productId, false).AnyAsync(x => x.FeeItemId == feeId);

    public override Task<List<BjTplItem>> InsertBatchAsync(List<BjTplItem> rows) =>
        InsertPricedAsync(rows,
            rows.Select(x => x.FeeItemId).ToArray(), false, async tx =>
            {
                var id = rows[0].XsBjTplId;
                var header = await Fsql.Select<BjTplInfo>().WithTransaction(tx)
                    .Where(x => x.Id == id && !x.IsDeleted).ForUpdate().FirstAsync()
                    ?? throw new BusinessException("报价主表不存在", ApiCodes.NotFound);
                return (header.ServKindId, header.ServTypeId, header.ServNameId);
            });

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
        await LoadPricesAsync(items, ct);
        return (total, items);
    }

}
