using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IServTypeViewRepository : IRepository
{
    Task<ServTypeView?> GetAsync(long id);
    Task<(long total, List<ServTypeView> items)> PageAsync(int page, int size, string? keyword);
}
