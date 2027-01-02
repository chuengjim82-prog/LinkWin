using LinkWin.Core.Dtos;
using LinkWin.Core.Localization;
using LinkWin.Dtos.Base.Basc;
using LinkWin.Repo.Base.Basc;
using Mapster;

namespace LinkWin.Serv.Base.Basc;

public partial class LangItemService(
    ILangItemRepository repo, ILangTextService translations, ILanguageResourceService texts) : ILangItemService
{
    public async Task<List<LanguageIssueDto>> CheckAsync(CancellationToken ct) =>
        (await repo.CheckAsync(ct)).Adapt<List<LanguageIssueDto>>();

    public async Task<PagedResult<LangItemDto>> PageAsync(LangItemQuery query, CancellationToken ct)
    {
        var (total, rows) = await repo.PageAsync(query.AreaId, query.MissingLanguageId, query, ct);
        var items = rows.Adapt<List<LangItemDto>>();
        await translations.FillAsync(items, ct);
        return new() { Total = total, Items = items };
    }

    // 文本和译文仍通过共享服务在同一事务中维护。
    public async Task<int> SaveAsync(int id, LangItemInput? input, CancellationToken ct)
    {
        if (input == null) await texts.DeleteAsync(id, ct);
        else
        {
            var change = new TextChange(input.AreaId, input.TextCode, input.TextName, input.DefaultVal,
                input.Translations, input.SortIndex, input.Remark);
            if (id == 0) return await texts.CreateAsync(change, ct);
            await texts.UpdateAsync(id, change, ct);
        }
        return id;
    }
}
