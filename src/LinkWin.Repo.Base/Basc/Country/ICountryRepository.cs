using LinkWin.Ent.Base.Basc;
using LinkWin.Repository.Localization;

namespace LinkWin.Repo.Base.Basc;

public partial interface ICountryRepository : IDataNameRepository<Country>
{
    Task<Country?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<Country> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default);
}
