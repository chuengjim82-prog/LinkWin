using LinkWin.Core.Localization;
using LinkWin.Service.Localization;
using LinkWin.Repository;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Dtos.Bzss.Base;
using Mapster;

namespace LinkWin.Serv.Bzss.Base;

public partial class Serv4ItemAttnService(IServ4ItemAttnRepository repo, ILangTextService texts) : IServ4ItemAttnService
{
    private async Task<List<Serv4ItemAttnDto>> ResolveAsync(List<Serv4ItemAttn> rows, CancellationToken ct)
    {
        var items = rows.Adapt<List<Serv4ItemAttnDto>>();
        await DataNames.ResolveAsync(texts, items, ct, x => x.AttnType);
        foreach (var item in items.Where(x => x.NameLtId == 0 && !string.IsNullOrWhiteSpace(x.Remark)))
        {
            item.DisplayName = item.Remark!;
            item.Names = new Dictionary<string, string> { ["zh"] = item.Remark! };
        }
        return items;
    }

    public async Task<Serv4ItemAttnDto?> GetAsync(long id, CancellationToken ct = default)
    {
        var e = await repo.GetAsync(id, ct);
        return e == null ? null : (await ResolveAsync([e], ct))[0];
    }

    public async Task<PagedResult<Serv4ItemAttnDto>> PageAsync(Serv4ItemAttnQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await repo.PageAsync(q.Page, q.Size, q.Keyword, q.ServItemId, ct);
        return new PagedResult<Serv4ItemAttnDto>
        {
            Total = total,
            Items = await ResolveAsync(items, ct)
        };
    }

    public Task<long> CreateAsync(Serv4ItemAttnCreateDto dto) => SaveAsync(null, dto);
    public Task UpdateAsync(long id, Serv4ItemAttnUpdateDto dto) => SaveAsync(id, dto);

    private async Task<long> SaveAsync(long? id, Serv4ItemAttnCreateDto dto)
    {
        var name = await DataNameChange.PrepareAsync(texts, dto.Names);
        var result = await texts.InTransactionAsync(async session =>
        {
            var tx = session.Transaction;
            var row = id.HasValue ? await repo.LockAsync(id.Value, tx) : new Serv4ItemAttn();
            var before = id.HasValue ? AuditChanges.CaptureBefore(row) : null;
            var area = await repo.AreaAsync(row, tx);
            dto.Adapt(row);
            row.AttnType = dto.AttnType.Trim();
            row.OcrAction = string.IsNullOrWhiteSpace(dto.OcrAction) ? null : dto.OcrAction.Trim();
            if (row.OcrAction != null && !System.Text.RegularExpressions.Regex.IsMatch(row.OcrAction, @"^[A-Za-z][A-Za-z0-9_]{0,63}$"))
                throw new BusinessException("识别分类编码格式错误");
            if (!id.HasValue)
            {
                row.NameLtId = await name.ReserveAsync(session, area, row.AttnType, row.SortIndex);
                await repo.PersistAsync(row, tx);
            }
            row.NameLtId = await name.SaveAsync(session, area, row.Id, row.NameLtId, row.AttnType, row.SortIndex);
            if (id.HasValue) await repo.PersistAsync(row, tx);
            return (before, row);
        });
        AuditChanges.Record(result.before, result.row);
        return result.row.Id;
    }

    public async Task DeleteAsync(long id)
    {
        var result = await texts.InTransactionAsync(async session =>
        {
            var row = await repo.LockAsync(id, session.Transaction);
            var before = AuditChanges.CaptureBefore(row);
            await repo.AreaAsync(row, session.Transaction);
            if (row.NameLtId is int nameId) await session.DeleteAsync(nameId);
            row.IsDeleted = true;
            await repo.PersistAsync(row, session.Transaction);
            return (before, row);
        });
        AuditChanges.Record(result.before, result.row);
    }
}
