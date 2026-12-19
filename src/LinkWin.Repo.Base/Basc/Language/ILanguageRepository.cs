using System.Data.Common;
using LinkWin.Ent.Base.Basc;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Basc;

public partial interface ILanguageRepository : IRepository
{
    Task<List<Language>> ListAsync(CancellationToken ct);
    Task<bool> HasUsersAsync(int languageId, DbTransaction tx, CancellationToken ct);
    Task<int> WriteAsync(Func<LanguageAdminSession<Language>, Task<int>> action, CancellationToken ct);
}
