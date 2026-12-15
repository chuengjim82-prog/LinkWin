using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IServicesViewRepository : IRepository
{
    Task<ServicesView?> GetAsync(long id);
    Task<(long total, List<ServicesView> items)> PageAsync(int page, int size, string? keyword, long? itemId, long? nameId);
}
