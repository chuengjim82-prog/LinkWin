using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Auth;

public partial interface ICrudInfoRepository
{
    Task<T> WithHierarchyAsync<T>(Func<HierarchySession<CrudInfo>, Task<T>> action);
}
