using LinkWin.Repo.Bzss.Base;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Core.Dtos;
using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.FinsXs;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.FinsXs;

public partial class BjItemRepository : BjPricedRepository<BjItem, BjItem3Qty, BjItem4Dlv>, IBjItemRepository
{
    public BjItemRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser, x => x.XsBjInfoId) { }

    public Task<BjItem?> GetAsync(int id, CancellationToken ct = default) => GetPricedAsync(id, ct);
    public Task<bool> HasItemsAsync(int quoteId) =>
        Repo.Select.AnyAsync(x => !x.IsDeleted && x.XsBjInfoId == quoteId);
    public Task<bool> AllowsFeeAsync(int kindId, int typeId, int productId, int feeId) =>
        Fsql.Select<FeeItemXView>().ForQuote(Fsql, kindId, typeId, productId, false).AnyAsync(x => x.FeeItemId == feeId);

    public override Task<List<BjItem>> InsertBatchAsync(List<BjItem> rows) =>
        InsertPricedAsync(rows,
            rows.Select(x => x.FeeItemId).ToArray(), false, async tx =>
            {
                var id = rows[0].XsBjInfoId;
                var header = await Fsql.Select<BjInfo>().WithTransaction(tx)
                    .Where(x => x.Id == id && !x.IsDeleted).ForUpdate().FirstAsync()
                    ?? throw new BusinessException("报价主表不存在", ApiCodes.NotFound);
                return (header.ServKindId, header.ServTypeId, header.ServNameId);
            });

    public async Task<(long total, List<BjItem> items)> PageAsync(int page, int size, string? keyword, int? xsBjInfoId = null, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        if (xsBjInfoId is int quoteId)
            select = select.Where(x => x.XsBjInfoId == quoteId);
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
