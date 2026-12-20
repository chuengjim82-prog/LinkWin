using LinkWin.Ent.Base.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Base;

public partial interface ICountryRepository : IRepository, IReferenceRepository<Country>
{
    Task<Country?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<Country> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default);
}
