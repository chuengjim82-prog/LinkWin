using LinkWin.Ent.Base.Auth;

namespace LinkWin.Repo.Base.Auth;

public partial interface ICrudMenuRepository
{
    Task<List<CrudMenu>> ListAllAsync();
}
