using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IServicesViewRepository : IRepository
{
    Task<ServicesView?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<ServicesView> items)> PageAsync(int page, int size, string? keyword, int? itemId, int? nameId, CancellationToken ct = default);
}
