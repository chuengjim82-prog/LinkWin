using LinkWin.Service.Localization;
using LinkWin.Ent.Base.Basc;
using LinkWin.Repo.Base.Basc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Basc;
using LinkWin.Core.Localization;
using LinkWin.Repository;
using Mapster;

namespace LinkWin.Serv.Base.Basc;

public partial class OptionKindService(IOptionKindRepository repo, ILangTextService texts) : IOptionKindService
{
    private async Task<List<OptionKindDto>> ResolveAsync(List<OptionKind> rows, CancellationToken ct)
    {
        var names = await texts.GetListAsync(rows.Select(x => x.NameLtId), ct);
        var items = rows.Adapt<List<OptionKindDto>>();
        foreach (var item in items)
        {
            if (names.TryGetValue(item.NameLtId, out var name))
            {
                item.Names = name.Values;
                item.DisplayName = name.DisplayName;
            }
            else item.DisplayName = item.KindCode;
        }
        return items;
    }

    public async Task<OptionKindDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var row = await repo.GetAsync(id, ct);
        return row == null ? null : (await ResolveAsync([row], ct))[0];
    }

    public async Task<PagedResult<OptionKindDto>> PageAsync(OptionKindQueryDto q, CancellationToken ct = default)
    {
        var (total, rows) = await repo.PageAsync(q.Page, q.Size, q.Keyword, q.AppsId, ct);
        return new() { Total = total, Items = await ResolveAsync(rows, ct) };
    }

    public Task<int> CreateAsync(OptionKindCreateDto dto) => SaveAsync(null, dto);
    public Task UpdateAsync(int id, OptionKindUpdateDto dto) => SaveAsync(id, dto);

    private async Task<int> SaveAsync(int? id, OptionKindCreateDto dto)
    {
        var name = await DataNameChange.PrepareAsync(texts, dto.Names);
        var result = await texts.InTransactionAsync(async session =>
        {
            var tx = session.Transaction;
            var row = id.HasValue ? await repo.LockAsync(id.Value, tx) : new OptionKind();
            var before = id.HasValue ? AuditChanges.CaptureBefore(row) : null;
            row.AppsId = dto.AppsId;
            row.KindCode = dto.KindCode.Trim();
            row.SortIndex = dto.SortIndex;
            row.Remark = dto.Remark;
            await repo.ValidateAsync(tx, row);
            var area = await repo.NameAreaAsync(tx, row);
            if (!id.HasValue)
            {
                row.NameLtId = await session.CreateAsync(new TextChange(area, $"Pending.{Guid.NewGuid():N}",
                    row.KindCode, name.Chinese, new Dictionary<int, string?>(), row.SortIndex));
                await repo.InsertAsync(row, tx);
            }
            row.NameLtId = await name.SaveAsync(session, area, row.Id, row.NameLtId, row.KindCode, row.SortIndex);
            await repo.SaveAsync(row, tx, !id.HasValue);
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
