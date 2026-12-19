using System.Data.Common;
using LinkWin.Ent.Base.Basc;
using LinkWin.Repository;
using Microsoft.Extensions.DependencyInjection;

namespace LinkWin.Repo.Base.Basc;

public partial class LangTextItemRepository(
    [FromKeyedServices(DbKeys.Base)] IFreeSql db, ICurrentUser user)
    : RepositoryBase<LangTextItem, int>(db, user), ILangTextItemRepository
{
    public Task<List<LangTextItem>> ListAsync(int[] textIds, CancellationToken ct) =>
        Fsql.Select<LangTextItem>().Where(x => !x.IsDeleted && textIds.Contains(x.LangTextId)).ToListAsync(ct);

    public Task<bool> HasTranslationsAsync(int languageId, DbTransaction tx, CancellationToken ct) =>
        Fsql.Select<LangTextItem>().WithTransaction(tx)
            .AnyAsync(x => !x.IsDeleted && x.LanguageId == languageId, ct);
}
