using System.Data.Common;
using LinkWin.Ent.Base.Basc;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Basc;

public partial interface ILangTextRepository : IRepository
{
    Task<int> WriteMissingAsync(int[] ids, Func<LanguageAdminSession<LangText>, Task<int>> action, CancellationToken ct);
    Task<List<LangItem>> ActiveItemsAsync(int[] ids, DbTransaction tx, CancellationToken ct);
    Task<List<Language>> ActiveLanguagesAsync(DbTransaction tx, CancellationToken ct);
    Task<List<LangText>> ListAsync(int[] langItemIds, CancellationToken ct);
    Task<bool> HasTranslationsAsync(int languageId, DbTransaction tx, CancellationToken ct);
}
