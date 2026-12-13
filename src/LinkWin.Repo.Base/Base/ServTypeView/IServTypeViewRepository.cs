using LinkWin.Ent.Base.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Base;

public partial interface IServTypeViewRepository : IRepository
{
    Task<ServTypeView?> GetAsync(long id);
    Task<(long total, List<ServTypeView> items)> PageAsync(int page, int size, string? keyword);
}
