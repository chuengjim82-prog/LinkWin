using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Auth;

public partial interface IAppsMenuRepository
{
    Task<T> WithHierarchyAsync<T>(Func<HierarchySession<AppsMenu>, Task<T>> action);
}
