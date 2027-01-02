using LinkWin.Core.Localization;
using LinkWin.Service.Localization;
using LinkWin.Repository;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Dtos.Bzss.Base;
using Mapster;

namespace LinkWin.Serv.Bzss.Base;

public partial class Serv5AttnService(IServ5AttnRepository repo, ILanguageResourceService texts) : IServ5AttnService
{
    private async Task<List<Serv5AttnDto>> ResolveAsync(List<Serv5Attn> rows, CancellationToken ct)
    {
        var items = rows.Adapt<List<Serv5AttnDto>>();
        await DataNames.ResolveAsync(texts, items, ct, x => x.AttnType);
        return items;
    }

    public async Task<Serv5AttnDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var e = await repo.GetAsync(id, ct);
        return e == null ? null : (await ResolveAsync([e], ct))[0];
    }

    public async Task<PagedResult<Serv5AttnDto>> PageAsync(Serv5AttnQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await repo.PageAsync(q.Page, q.Size, q.Keyword, q.ServKindId, q.IsActived, ct);
        return new PagedResult<Serv5AttnDto>
        {
            Total = total,
            Items = await ResolveAsync(items, ct)
        };
    }

    public Task<int> CreateAsync(Serv5AttnCreateDto dto) => SaveAsync(null, dto);
    public Task UpdateAsync(int id, Serv5AttnUpdateDto dto) => SaveAsync(id, dto);

    private async Task<int> SaveAsync(int? id, Serv5AttnCreateDto dto)
    {
        var name = await DataNameChange.PrepareAsync(texts, dto.Names);
        var result = await texts.InTransactionAsync(async session =>
        {
            var tx = session.Transaction;
            var row = id.HasValue ? await repo.LockAsync(id.Value, tx) : new Serv5Attn();
            var before = id.HasValue ? AuditChanges.CaptureBefore(row) : null;
            var area = await repo.AreaAsync(row, tx);
            if (id.HasValue && (row.ServKindId != dto.ServKindId || row.AttnType != dto.AttnType.Trim()))
                await repo.RequireUnusedAsync(row.Id, tx);
            dto.Adapt(row);
            row.AttnType = dto.AttnType.Trim();
            row.NameLtCn = name.Chinese;
            row.OcrAction = !dto.NeExtract || string.IsNullOrWhiteSpace(dto.OcrAction) ? null : dto.OcrAction.Trim();
            if (row.NeExtract && row.OcrAction == null) throw new BusinessException("请填写识别分类编码");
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

    public async Task DeleteAsync(int id)
    {
        var result = await texts.InTransactionAsync(async session =>
        {
            var row = await repo.LockAsync(id, session.Transaction);
            var before = AuditChanges.CaptureBefore(row);
            await repo.AreaAsync(row, session.Transaction);
            await repo.RequireUnusedAsync(id, session.Transaction);
            await session.DeleteAsync(row.NameLtId);
            row.IsDeleted = true;
            await repo.PersistAsync(row, session.Transaction);
            return (before, row);
        });
        AuditChanges.Record(result.before, result.row);
    }
}
