using System.Data.Common;
using LinkWin.Core.Localization;
using LinkWin.Ent.Base.Auth;
using LinkWin.Ent.Base.Basc;
using LinkWin.Repository;
using Microsoft.Extensions.DependencyInjection;

namespace LinkWin.Repo.Base.Basc;

public partial class LanguageRepository(
    [FromKeyedServices(DbKeys.Base)] IFreeSql db, ICurrentUser user, ILanguageCache cache)
    : RepositoryBase<Language, int>(db, user), ILanguageRepository
{
    public Task<List<Language>> ListAsync(CancellationToken ct) =>
        Fsql.Select<Language>().Where(x => !x.IsDeleted)
            .OrderBy(x => x.SortIndex).OrderBy(x => x.Id).ToListAsync(ct);

    public Task<bool> HasUsersAsync(int languageId, DbTransaction tx, CancellationToken ct) =>
        Fsql.Select<User>().WithTransaction(tx)
            .AnyAsync(x => !x.IsDeleted && x.Language == languageId, ct);

    // 已删除语言也要参与编码查重，避免复用历史编码。
    public Task<int> WriteAsync(Func<LanguageAdminSession<Language>, Task<int>> action, CancellationToken ct) =>
        LanguageAdminSession<Language>.RunAsync(Fsql, Current, cache, action, ct, includeDeleted: true);
}
