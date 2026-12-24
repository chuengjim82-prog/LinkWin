using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IFeeItemXViewRepository : IRepository
{
    Task<(long total, List<FeeItemView> items)> ChoicesAsync(int page, int size, CancellationToken ct);
    Task<FeeItemXView?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<FeeItemXView> items)> PageAsync(int page, int size, string? keyword, int? servKindId, int? servTypeId, long? servItemId = null, CancellationToken ct = default, string? quoteSide = null, int? servNameId = null);
}
