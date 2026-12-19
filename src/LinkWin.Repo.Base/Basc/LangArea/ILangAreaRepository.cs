using System.Data.Common;
using LinkWin.Ent.Base.Auth;
using LinkWin.Ent.Base.Basc;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Basc;

public partial interface ILangAreaRepository : IRepository
{
    Task<List<LangArea>> ListAsync(CancellationToken ct);
    Task<List<AppsInfo>> AppsAsync(CancellationToken ct);
    Task<bool> AppExistsAsync(int appsId, DbTransaction tx, CancellationToken ct);
    Task<int> WriteAsync(Func<LanguageAdminSession<LangArea>, Task<int>> action, CancellationToken ct);
}
