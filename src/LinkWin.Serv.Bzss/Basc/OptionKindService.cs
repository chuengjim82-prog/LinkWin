using LinkWin.Ent.Bzss.Basc;
using LinkWin.Repo.Bzss.Basc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Basc;
using LinkWin.Core.Localization;
using LinkWin.Repository;
using Mapster;

namespace LinkWin.Serv.Bzss.Basc;

public partial class OptionKindService(IOptionKindRepository repo, ILangTextService texts) : IOptionKindService
{
    private async Task<List<OptionKindDto>> ResolveAsync(List<OptionKind> rows, CancellationToken ct)
    {
        var names = await texts.GetListAsync(rows.Select(x => x.NameLtId.GetValueOrDefault()), ct);
        var items = rows.Adapt<List<OptionKindDto>>();
        foreach (var item in items)
        {
            if (item.NameLtId is int id && names.TryGetValue(id, out var name))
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
        var (total, rows) = await repo.PageAsync(q.Page, q.Size, q.Keyword, ct);
        return new() { Total = total, Items = await ResolveAsync(rows, ct) };
    }

    public Task<int> CreateAsync(OptionKindCreateDto dto) => SaveAsync(null, dto);
    public Task UpdateAsync(int id, OptionKindUpdateDto dto) => SaveAsync(id, dto);

    private async Task<int> SaveAsync(int? id, OptionKindCreateDto dto)
    {
        if (dto.Names == null || !dto.Names.TryGetValue("zh", out var zh) || string.IsNullOrWhiteSpace(zh))
            throw new BusinessException("请填写中文名称");
        var languages = (await texts.GetLanguagesAsync()).ToDictionary(l => l.LangCode);
        var translations = new Dictionary<int, string?>();
        foreach (var (code, value) in dto.Names)
        {
            if (code == "zh") continue;
            if (!languages.TryGetValue(code, out var language))
                throw new BusinessException("可用语言已变化，请刷新后重试");
            translations[language.Language] = value?.Trim();
        }

        var result = await texts.InTransactionAsync(async session =>
        {
            var tx = session.Transaction;
            var row = id.HasValue ? await repo.LockAsync(id.Value, tx) : new OptionKind();
            var before = id.HasValue ? AuditChanges.CaptureBefore(row) : null;
            row.KindCode = dto.KindCode.Trim();
            row.SortIndex = dto.SortIndex;
            row.Remark = dto.Remark;
            var area = await repo.NameAreaAsync(tx, row);
            if (!id.HasValue) await repo.InsertAsync(row, tx);
            // 使用稳定的类别主键，修改业务编码不会创建新文本。
            var change = new TextChange(area, $"Name.{row.Id}", row.KindCode, zh.Trim(), translations, row.SortIndex);
            if (row.NameLtId is int textId) await session.UpdateAsync(textId, change);
            else row.NameLtId = await session.CreateAsync(change);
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
            if (row.NameLtId is int textId)
            {
                await repo.NameAreaAsync(tx, row);
                await session.DeleteAsync(textId);
            }
            row.IsDeleted = true;
            await repo.SaveAsync(row, tx);
            return (before, row);
        });
        AuditChanges.Record(result.before, result.row);
    }
}
