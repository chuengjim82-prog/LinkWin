using LinkWin.Service.Localization;
using LinkWin.Ent.Base.Basc;
using LinkWin.Repo.Base.Basc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Basc;
using LinkWin.Core.Localization;
using LinkWin.Repository;
using Mapster;

namespace LinkWin.Serv.Base.Basc;

public partial class OptionItemService(IOptionItemRepository repo, IOptionKindRepository kinds,
    ILangTextService texts) : IOptionItemService
{
    private async Task<List<OptionItemDto>> ResolveAsync(List<OptionItem> rows, CancellationToken ct)
    {
        var names = await texts.GetListAsync(rows.Select(x => x.NameLtId), ct);
        var items = rows.Adapt<List<OptionItemDto>>();
        foreach (var item in items)
        {
            if (names.TryGetValue(item.NameLtId, out var name))
            {
                item.Names = name.Values;
                item.DisplayName = name.DisplayName;
            }
            else item.DisplayName = item.ItemCode;
        }
        return items;
    }

    public async Task<OptionItemDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var row = await repo.GetAsync(id, ct);
        return row == null ? null : (await ResolveAsync([row], ct))[0];
    }

    public async Task<PagedResult<OptionItemDto>> PageAsync(OptionItemQueryDto q, CancellationToken ct = default)
    {
        var (total, rows) = await repo.PageAsync(q.Page, q.Size, q.Keyword, q.KindId, ct);
        return new() { Total = total, Items = await ResolveAsync(rows, ct) };
    }

    public async Task<PagedResult<OptionItemDto>> LookupAsync(string appCode, string kindCode, PagedQuery query, CancellationToken ct)
    {
        var kindId = await kinds.ResolveAsync(appCode, kindCode, ct);
        if (kindId is not > 0) return new() { Total = 0, Items = [] };
        var (total, rows) = await repo.PageAsync(query.Page, query.Size, query.Keyword, kindId, ct);
        return new() { Total = total, Items = await ResolveAsync(rows, ct) };
    }

    public Task<int> CreateAsync(OptionItemCreateDto dto) => SaveAsync(null, dto);
    public Task UpdateAsync(int id, OptionItemUpdateDto dto) => SaveAsync(id, dto);

    private async Task<int> SaveAsync(int? id, OptionItemCreateDto dto)
    {
        var name = await DataNameChange.PrepareAsync(texts, dto.Names);
        var result = await texts.InTransactionAsync(async session =>
        {
            var tx = session.Transaction;
            // 与删除类别使用同一行锁和事务，移动时先校验目标类别。
            await kinds.LockAsync(dto.KindId, tx);
            var row = id.HasValue ? await repo.LockAsync(id.Value, tx) : new OptionItem();
            var before = id.HasValue ? AuditChanges.CaptureBefore(row) : null;
            row.KindId = dto.KindId;
            row.ItemCode = dto.ItemCode.Trim();
            row.SortIndex = dto.SortIndex;
            row.Remark = dto.Remark;
            var area = await repo.NameAreaAsync(tx, row);
            if (!id.HasValue)
            {
                // 名称外键非空。先建文本，取得项目自增主键后在同一事务内定稿编码。
                row.NameLtId = await session.CreateAsync(new TextChange(area, $"Pending.{Guid.NewGuid():N}",
                    row.ItemCode, name.Chinese, new Dictionary<int, string?>(), row.SortIndex));
                await repo.InsertAsync(row, tx);
            }
            await name.SaveAsync(session, area, row.Id, row.NameLtId, row.ItemCode, row.SortIndex);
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
