using System.Data.Common;
using LinkWin.Ent.Base.Auth;
using LinkWin.Core.Localization;
using LinkWin.Ent.Base.Basc;
using LinkWin.Repository;
using Microsoft.Extensions.DependencyInjection;

namespace LinkWin.Repo.Base.Basc;

public partial class LangAreaRepository(
    [FromKeyedServices(DbKeys.Base)] IFreeSql db, ICurrentUser user, ILanguageCache cache)
    : RepositoryBase<LangArea, int>(db, user), ILangAreaRepository
{
    public Task<List<LangArea>> ListAsync(CancellationToken ct) =>
        Fsql.Select<LangArea>().Where(x => !x.IsDeleted)
            .OrderBy(x => x.SortIndex).OrderBy(x => x.Id).ToListAsync(ct);

    public Task<List<AppsInfo>> AppsAsync(CancellationToken ct) =>
        Fsql.Select<AppsInfo>().Where(x => !x.IsDeleted)
            .ToListAsync(x => new AppsInfo { Id = x.Id, NameLtId = x.NameLtId, NameLtCn = x.NameLtCn, AppsCode = x.AppsCode }, ct);

    public Task<bool> AppExistsAsync(int appsId, DbTransaction tx, CancellationToken ct) =>
        Fsql.Select<AppsInfo>().WithTransaction(tx).AnyAsync(x => x.Id == appsId && !x.IsDeleted, ct);

    public Task<int> WriteAsync(Func<LanguageAdminSession<LangArea>, Task<int>> action, CancellationToken ct) =>
        LanguageAdminSession<LangArea>.RunAsync(Fsql, Current, cache, action, ct);
}
