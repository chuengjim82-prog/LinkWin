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
    ILanguageResourceService texts) : IOptionItemService
{
    private Task<List<OptionItemDto>> ResolveAsync(List<OptionItem> rows, CancellationToken ct)
        => DataNames.ResolveAsync(texts, rows.Adapt<List<OptionItemDto>>(), ct,
            item => item.ItemCode);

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
            await name.SaveRowAsync(session, area, row, row.ItemCode, row.SortIndex,
                () => repo.InsertAsync(row, tx));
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
