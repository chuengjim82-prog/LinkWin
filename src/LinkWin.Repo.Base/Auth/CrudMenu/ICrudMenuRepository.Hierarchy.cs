using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Auth;

public partial interface ICrudMenuRepository
{
    Task<T> WithHierarchyAsync<T>(Func<HierarchySession<CrudMenu>, Task<T>> action);
}
