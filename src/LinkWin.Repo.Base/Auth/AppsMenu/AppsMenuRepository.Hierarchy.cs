using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Auth;

public partial class AppsMenuRepository
{
    public Task<T> WithHierarchyAsync<T>(Func<HierarchySession<AppsMenu>, Task<T>> action)
        => HierarchySession<AppsMenu>.RunAsync(Fsql, Current, action);
}
