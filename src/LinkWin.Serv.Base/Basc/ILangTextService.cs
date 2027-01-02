using LinkWin.Dtos.Base.Basc;
using LinkWin.Service;

namespace LinkWin.Serv.Base.Basc;

public partial interface ILangTextService : IService
{
    Task<int> SaveMissingAsync(List<MissingTranslationInput> rows, CancellationToken ct);
    Task FillAsync(IReadOnlyList<LangItemDto> texts, CancellationToken ct);
}
