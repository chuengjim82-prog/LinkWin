using LinkWin.Service.Localization;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Core.Localization;
using LinkWin.Repository;
using Mapster;

namespace LinkWin.Serv.Bzss.Base;

public partial class FeeUnitService(IFeeUnitRepository repo, ILangTextService texts) : IFeeUnitService
{
    private async Task<List<FeeUnitDto>> ResolveAsync(List<FeeUnit> rows, CancellationToken ct)
    {
        var names = await texts.GetListAsync(rows.Select(x => x.NameLtId), ct);
        var items = rows.Adapt<List<FeeUnitDto>>();
        foreach (var item in items)
        {
            if (names.TryGetValue(item.NameLtId, out var name))
            {
                item.Names = name.Values;
                item.DisplayName = name.DisplayName;
            }
            else item.DisplayName = $"费用单位 #{item.Id}";
        }
        return items;
    }

    public async Task<FeeUnitDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var row = await repo.GetAsync(id, ct);
        return row == null ? null : (await ResolveAsync([row], ct))[0];
    }

    public async Task<PagedResult<FeeUnitDto>> PageAsync(FeeUnitQueryDto q, CancellationToken ct = default)
    {
        var (total, rows) = await repo.PageAsync(q.Page, q.Size, q.Keyword, ct);
        return new() { Total = total, Items = await ResolveAsync(rows, ct) };
    }

    public Task<int> CreateAsync(FeeUnitCreateDto dto) => SaveAsync(null, dto);
    public Task UpdateAsync(int id, FeeUnitUpdateDto dto) => SaveAsync(id, dto);

    private async Task<int> SaveAsync(int? id, FeeUnitCreateDto dto)
    {
        var name = await DataNameChange.PrepareAsync(texts, dto.Names);
        var result = await texts.InTransactionAsync(async session =>
        {
            var tx = session.Transaction;
            var row = id.HasValue ? await repo.LockAsync(id.Value, tx) : new FeeUnit();
            var before = id.HasValue ? AuditChanges.CaptureBefore(row) : null;
            row.IsActived = dto.IsActived;
            row.SortIndex = dto.SortIndex;
            row.Remark = dto.Remark;
            var area = await repo.NameAreaAsync(tx, row);
            if (!id.HasValue)
            {
                // 先取得非空名称编号，插入业务行后再用主键确定文本编码。
                row.NameLtId = await session.CreateAsync(new TextChange(area, $"Pending.{Guid.NewGuid():N}",
                    "费用单位", name.Chinese, new Dictionary<int, string?>(), row.SortIndex));
                await repo.InsertAsync(row, tx);
            }
            await name.SaveAsync(session, area, row.Id, row.NameLtId, $"费用单位 {row.Id}", row.SortIndex);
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
            await repo.EnsureEmptyAsync(id, tx);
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
