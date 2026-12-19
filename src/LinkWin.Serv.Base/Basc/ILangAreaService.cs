using LinkWin.Dtos.Base.Basc;
using LinkWin.Service;

namespace LinkWin.Serv.Base.Basc;

public partial interface ILangAreaService : IService
{
    Task<List<LanguageApp>> AppsAsync(CancellationToken ct);
    Task<List<LangAreaDto>> ListAsync(CancellationToken ct);
    Task<int> SaveAsync(int id, LangAreaInput? input, CancellationToken ct);
}
