using System.Data.Common;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository.Localization;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IFeeUnitRepository : IDataNameRepository<FeeUnit>
{
    Task<FeeUnit?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<FeeUnit> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default);
    Task EnsureEmptyAsync(int id, DbTransaction tx);
}
