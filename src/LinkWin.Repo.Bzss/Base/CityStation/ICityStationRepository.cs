using System.Data.Common;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository.Localization;

namespace LinkWin.Repo.Bzss.Base;

public partial interface ICityStationRepository : IDataNameRepository<CityStation>
{
    Task<CityStation?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<CityStation> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default);
    Task ValidateCityAsync(int cityId, string chinese, DbTransaction tx);
    Task CheckDeliveryRoutesAsync(int id, DbTransaction tx);
}
