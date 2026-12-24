using LinkWin.Service.Localization;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repo.Base.Auth;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;
using LinkWin.Core.Localization;
using LinkWin.Repository;
using Mapster;

namespace LinkWin.Serv.Base.Auth;

public partial class AppsInfoService(IAppsInfoRepository repo, ILangTextService texts) : IAppsInfoService
{
    private async Task<List<AppsInfoDto>> ResolveAsync(List<AppsInfo> rows, CancellationToken ct)
    {
        var names = await texts.GetListAsync(rows.Select(x => x.NameLtId), ct);
        var items = rows.Adapt<List<AppsInfoDto>>();
        foreach (var item in items)
        {
            if (names.TryGetValue(item.NameLtId, out var name))
            {
                item.Names = name.Values;
                item.DisplayName = name.DisplayName;
            }
            else item.DisplayName = item.AppsCode ?? item.Id.ToString();
            item.AppsName = item.DisplayName;
        }
        return items;
    }

    public async Task<AppsInfoDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var row = await repo.GetAsync(id, ct);
        return row == null ? null : (await ResolveAsync([row], ct))[0];
    }

    public async Task<PagedResult<AppsInfoDto>> PageAsync(AppsInfoQueryDto q, CancellationToken ct = default)
    {
        var (total, rows) = await repo.PageAsync(q.Page, q.Size, q.Keyword, q.All, ct);
        return new() { Total = total, Items = await ResolveAsync(rows, ct) };
    }

    public Task<int> CreateAsync(AppsInfoCreateDto dto) => SaveAsync(null, dto);
    public Task UpdateAsync(int id, AppsInfoUpdateDto dto) => SaveAsync(id, dto);

    private async Task<int> SaveAsync(int? id, AppsInfoCreateDto dto)
    {
        var name = await DataNameChange.PrepareAsync(texts, dto.Names);
        var result = await texts.InTransactionAsync(async session =>
        {
            var tx = session.Transaction;
            var row = id.HasValue ? await repo.LockAsync(id.Value, tx) : new AppsInfo();
            var before = id.HasValue ? AuditChanges.CaptureBefore(row) : null;
            dto.Adapt(row);
            var code = row.AppsCode?.Trim() ?? "";
            var area = await repo.NameAreaAsync(tx, row);
            if (!id.HasValue)
            {
                row.NameLtId = await session.CreateAsync(new TextChange(area, $"Pending.{Guid.NewGuid():N}",
                    code, name.Chinese, new Dictionary<int, string?>(), row.SortIndex ?? 0));
                await repo.InsertAsync(row, tx);
            }
            row.NameLtId = await name.SaveAsync(session, area, row.Id, row.NameLtId, code, row.SortIndex ?? 0);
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
