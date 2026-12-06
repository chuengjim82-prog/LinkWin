using LinkWin.Ent.Base.Auth;
using LinkWin.Repo.Base.Abstractions;

namespace LinkWin.Repo.Base.Auth;

public partial class CrudInfoRepository
{
    public Task<T> WithHierarchyAsync<T>(Func<HierarchySession<CrudInfo>, Task<T>> action)
        => HierarchySession<CrudInfo>.RunAsync(Fsql, Current, action);
}
