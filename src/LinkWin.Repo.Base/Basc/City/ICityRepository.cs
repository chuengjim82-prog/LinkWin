using LinkWin.Ent.Base.Basc;
using LinkWin.Repository.Localization;

namespace LinkWin.Repo.Base.Basc;

public partial interface ICityRepository : IDataNameRepository<City>
{
    Task<City?> GetAsync(int id, CancellationToken ct = default);
    Task CheckDeliveryRoutesAsync(int id, System.Data.Common.DbTransaction tx);
    Task<(long total, List<City> items)> PageAsync(int page, int size, string? keyword, int? countryId = null, CancellationToken ct = default);
}
