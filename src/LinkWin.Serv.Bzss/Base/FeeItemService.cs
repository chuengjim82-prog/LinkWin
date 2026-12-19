using LinkWin.Service.Localization;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Core.Localization;
using LinkWin.Repository;
using Mapster;

namespace LinkWin.Serv.Bzss.Base;

public partial class FeeItemService(IFeeItemRepository repo, ILangTextService texts) : IFeeItemService
{
    private async Task<List<FeeItemDto>> ResolveAsync(List<FeeItem> rows, CancellationToken ct)
    {
        var names = await texts.GetListAsync(rows.Select(x => x.NameLtId), ct);
        var items = rows.Adapt<List<FeeItemDto>>();
        foreach (var item in items)
        {
            if (names.TryGetValue(item.NameLtId, out var name))
            {
                item.Names = name.Values;
                item.DisplayName = name.DisplayName;
            }
            else item.DisplayName = $"费用项目 #{item.Id}";
        }
        return items;
    }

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
            if (!id.HasValue)
            {
                // 先取得非空名称编号，插入业务行后再用主键确定文本编码。
                row.NameLtId = await session.CreateAsync(new TextChange(area, $"Pending.{Guid.NewGuid():N}",
                    "费用项目", name.Chinese, new Dictionary<int, string?>(), row.SortIndex));
                await repo.InsertAsync(row, tx);
            }
            await name.SaveAsync(session, area, row.Id, row.NameLtId, $"费用项目 {row.Id}", row.SortIndex);
            if (id.HasValue) await repo.SaveAsync(row, tx);
            return (before, row);
        });
        AuditChanges.Record(result.before, result.row);
        return result.row.Id;
    }

    public async Task DeleteAsync(int id)
    {
        var result = await texts.InTransactionAsync(async session =>
        {
            var tx = session.Transaction;
            var row = await repo.LockAsync(id, tx);
            var before = AuditChanges.CaptureBefore(row);
            await repo.NameAreaAsync(tx, row);
            await session.DeleteAsync(row.NameLtId);
            row.IsDeleted = true;
            await repo.SaveAsync(row, tx);
            return (before, row);
        });
        AuditChanges.Record(result.before, result.row);
    }
}
