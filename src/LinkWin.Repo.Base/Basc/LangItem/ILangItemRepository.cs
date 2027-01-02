using System.Data.Common;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Base.Basc;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Basc;

public partial interface ILangItemRepository : IRepository
{
    Task<List<LanguageIssueRow>> CheckAsync(CancellationToken ct);
    Task<List<int>> TextAreaIdsAsync(CancellationToken ct);
    Task<bool> HasTextsAsync(int areaId, DbTransaction tx, CancellationToken ct);
    Task<(long Total, List<LangItem> Rows)> PageAsync(int areaId, int? missingLanguageId, PagedQuery query, CancellationToken ct);
}
