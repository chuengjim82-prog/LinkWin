using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Basc;
using LinkWin.Service;

namespace LinkWin.Serv.Base.Basc;

public partial interface ILangItemService : IService
{
    Task<List<LanguageIssueDto>> CheckAsync(CancellationToken ct);
    Task<PagedResult<LangItemDto>> PageAsync(LangItemQuery query, CancellationToken ct);
    Task<int> SaveAsync(int id, LangItemInput? input, CancellationToken ct);
}
