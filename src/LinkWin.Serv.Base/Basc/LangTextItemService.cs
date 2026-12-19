using LinkWin.Dtos.Base.Basc;
using LinkWin.Repo.Base.Basc;

namespace LinkWin.Serv.Base.Basc;

public partial class LangTextItemService(ILangTextItemRepository repo) : ILangTextItemService
{
    public async Task FillAsync(IReadOnlyList<LangTextDto> texts, CancellationToken ct)
    {
        if (texts.Count == 0) return;
        var ids = texts.Select(x => x.Id).ToArray();
        var translations = (await repo.ListAsync(ids, ct)).ToLookup(x => x.LangTextId);
        foreach (var text in texts)
            text.Translations = translations[text.Id].ToDictionary(x => x.LanguageId, x => (string?)x.LangTextVal);
    }
}
