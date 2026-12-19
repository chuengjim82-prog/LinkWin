using LinkWin.Dtos.Base.Basc;
using LinkWin.Service;

namespace LinkWin.Serv.Base.Basc;

public partial interface ILanguageService : IService
{
    Task<LanguageCatalog> CatalogAsync(CancellationToken ct);
    Task<int> SaveAsync(int id, LanguageInput? input, CancellationToken ct);
}
