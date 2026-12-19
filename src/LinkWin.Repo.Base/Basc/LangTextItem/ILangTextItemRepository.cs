using System.Data.Common;
using LinkWin.Ent.Base.Basc;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Basc;

public partial interface ILangTextItemRepository : IRepository
{
    Task<List<LangTextItem>> ListAsync(int[] textIds, CancellationToken ct);
    Task<bool> HasTranslationsAsync(int languageId, DbTransaction tx, CancellationToken ct);
}
