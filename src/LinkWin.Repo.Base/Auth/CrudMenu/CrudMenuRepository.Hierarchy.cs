using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Auth;

public partial class CrudMenuRepository
{
    public Task<T> WithHierarchyAsync<T>(Func<HierarchySession<CrudMenu>, Task<T>> action)
        => HierarchySession<CrudMenu>.RunAsync(Fsql, Current, action);
}
