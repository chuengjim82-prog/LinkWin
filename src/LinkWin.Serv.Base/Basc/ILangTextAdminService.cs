using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Basc;
using LinkWin.Service;

namespace LinkWin.Serv.Base.Basc;

public partial interface ILangTextAdminService : IService
{
    Task<PagedResult<LangTextDto>> PageAsync(TextQuery query, CancellationToken ct);
    Task<int> SaveAsync(int id, LangTextInput? input, CancellationToken ct);
}
