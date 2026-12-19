using LinkWin.Dtos.Base.Basc;
using LinkWin.Service;

namespace LinkWin.Serv.Base.Basc;

public partial interface ILangTextItemService : IService
{
    Task FillAsync(IReadOnlyList<LangTextDto> texts, CancellationToken ct);
}
