using System.Data.Common;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository.Localization;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IFeeItemRepository : IDataNameRepository<FeeItem>
{
    Task<FeeItem?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<FeeItem> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default);
    Task ValidateUnitAsync(int id, DbTransaction tx);
}
