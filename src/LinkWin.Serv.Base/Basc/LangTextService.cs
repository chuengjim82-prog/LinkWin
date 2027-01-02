using LinkWin.Dtos.Base.Basc;
using LinkWin.Repo.Base.Basc;

namespace LinkWin.Serv.Base.Basc;

public partial class LangTextService(ILangTextRepository repo) : ILangTextService
{
    public async Task FillAsync(IReadOnlyList<LangItemDto> texts, CancellationToken ct)
    {
        if (texts.Count == 0) return;
        var ids = texts.Select(x => x.Id).ToArray();
        var translations = (await repo.ListAsync(ids, ct)).ToLookup(x => x.LangItemId);
        foreach (var text in texts)
            text.Translations = translations[text.Id].ToDictionary(x => x.LanguageId, x => (string?)x.LangTextVal);
    }
}
