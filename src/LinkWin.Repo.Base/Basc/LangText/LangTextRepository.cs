using LinkWin.Core.Localization;
using System.Data.Common;
using LinkWin.Ent.Base.Basc;
using LinkWin.Repository;
using Microsoft.Extensions.DependencyInjection;

namespace LinkWin.Repo.Base.Basc;

public partial class LangTextRepository(
    [FromKeyedServices(DbKeys.Base)] IFreeSql db, ICurrentUser user, ILanguageCache cache)
    : RepositoryBase<LangText, int>(db, user), ILangTextRepository
{
    public Task<int> WriteMissingAsync(int[] ids, Func<LanguageAdminSession<LangText>, Task<int>> action, CancellationToken ct) =>
        LanguageAdminSession<LangText>.RunAsync(Fsql, Current, cache, action, ct, scope: x => ids.Contains(x.LangItemId));

    public Task<List<LangItem>> ActiveItemsAsync(int[] ids, DbTransaction tx, CancellationToken ct) =>
        Fsql.Select<LangItem, LangArea>().WithTransaction(tx).InnerJoin((i, a) => i.AreaId == a.Id)
            .Where((i, a) => ids.Contains(i.Id) && !i.IsDeleted && !a.IsDeleted &&
                (a.AreaType == LangAreaType.Frontend || a.AreaType == LangAreaType.Backend || a.AreaType == LangAreaType.Data))
            .ForUpdate().ToListAsync((i, a) => i, ct);

    public Task<List<Language>> ActiveLanguagesAsync(DbTransaction tx, CancellationToken ct) =>
        Fsql.Select<Language>().WithTransaction(tx).Where(l => l.IsActived && !l.IsDeleted).ForUpdate().ToListAsync(ct);

    public Task<List<LangText>> ListAsync(int[] langItemIds, CancellationToken ct) =>
        Fsql.Select<LangText>().Where(x => !x.IsDeleted && langItemIds.Contains(x.LangItemId)).ToListAsync(ct);

    public Task<bool> HasTranslationsAsync(int languageId, DbTransaction tx, CancellationToken ct) =>
        Fsql.Select<LangText>().WithTransaction(tx)
            .AnyAsync(x => !x.IsDeleted && x.LanguageId == languageId, ct);
}
