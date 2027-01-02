using LinkWin.Service.Localization;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Core.Localization;
using LinkWin.Repository;
using Mapster;

namespace LinkWin.Serv.Bzss.Base;

public partial class FeeItemService(IFeeItemRepository repo, ILanguageResourceService texts) : IFeeItemService
{
    private Task<List<FeeItemDto>> ResolveAsync(List<FeeItem> rows, CancellationToken ct)
        => DataNames.ResolveAsync(texts, rows.Adapt<List<FeeItemDto>>(), ct,
            item => $"收支项目 #{item.Id}");

    public async Task<FeeItemDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var row = await repo.GetAsync(id, ct);
        return row == null ? null : (await ResolveAsync([row], ct))[0];
    }

    public async Task<PagedResult<FeeItemDto>> PageAsync(FeeItemQueryDto q, CancellationToken ct = default)
    {
        var (total, rows) = await repo.PageAsync(q.Page, q.Size, q.Keyword, ct);
        return new() { Total = total, Items = await ResolveAsync(rows, ct) };
    }

    public Task<int> CreateAsync(FeeItemCreateDto dto) => SaveAsync(null, dto);
    public Task UpdateAsync(int id, FeeItemUpdateDto dto) => SaveAsync(id, dto);

    private async Task<int> SaveAsync(int? id, FeeItemCreateDto dto)
    {
        var name = await DataNameChange.PrepareAsync(texts, dto.Names);
        var result = await texts.InTransactionAsync(async session =>
        {
            var tx = session.Transaction;
            var row = id.HasValue ? await repo.LockAsync(id.Value, tx) : new FeeItem();
            var before = id.HasValue ? AuditChanges.CaptureBefore(row) : null;
            await repo.ValidateUnitAsync(dto.FeeUnitId, tx);
            row.FeeUnitId = dto.FeeUnitId;
            row.SuppType = dto.SuppType;
            row.IsSale = dto.IsSale;
            row.IsBuy = dto.IsBuy;
            row.IsReimb = dto.IsReimb;
            row.IsActived = dto.IsActived;
            row.SortIndex = dto.SortIndex;
            row.Remark = dto.Remark;
            var area = await repo.NameAreaAsync(tx, row);
            await name.SaveRowAsync(session, area, row, "收支项目", row.SortIndex,
                () => repo.InsertAsync(row, tx), appendId: true);
            if (id.HasValue) await repo.SaveAsync(row, tx);
            return (before, row);
        });
        AuditChanges.Record(result.before, result.row);
        return result.row.Id;
    }

    public async Task DeleteAsync(int id)
    {
        var audit = await texts.InTransactionAsync(session => repo.DeleteNamedAsync(id, session));
        audit();
    }
}
