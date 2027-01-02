using LinkWin.Repo.Bzss.Base;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Core.Dtos;
using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.FinsCg;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.FinsCg;

public partial class BjTplItemRepository : BjPricedRepository<BjTplItem, BjTplItem3Qty, BjTplItem4Dlv>, IBjTplItemRepository
{
    public BjTplItemRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser, x => x.CgBjTplId) { }

    public Task<BjTplItem?> GetAsync(int id, CancellationToken ct = default) => GetPricedAsync(id, ct);
    public Task<bool> HasItemsAsync(int templateId) =>
        Repo.Select.AnyAsync(x => !x.IsDeleted && x.CgBjTplId == templateId);
    public Task<bool> AllowsFeeAsync(int kindId, int typeId, int productId, int feeId) =>
        Fsql.Select<FeeItemXView>().ForQuote(Fsql, kindId, typeId, productId, true).AnyAsync(x => x.FeeItemId == feeId);

    public override Task<List<BjTplItem>> InsertBatchAsync(List<BjTplItem> rows) =>
        InsertPricedAsync(rows,
            rows.Select(x => x.FeeItemId).ToArray(), true, async tx =>
            {
                var id = rows[0].CgBjTplId;
                var header = await Fsql.Select<BjTplInfo>().WithTransaction(tx)
                    .Where(x => x.Id == id && !x.IsDeleted).ForUpdate().FirstAsync()
                    ?? throw new BusinessException("报价主表不存在", ApiCodes.NotFound);
                return (header.ServKindId, header.ServTypeId, header.ServNameId);
            });

    public async Task<(long total, List<BjTplItem> items)> PageAsync(int page, int size, string? keyword, int? cgBjTplId = null, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        if (cgBjTplId is int templateId)
            select = select.Where(x => x.CgBjTplId == templateId);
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
