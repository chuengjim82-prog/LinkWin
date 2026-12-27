using System.Data.Common;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository.Localization;

namespace LinkWin.Repo.Bzss.Base;

public partial interface ICustPortRepository : IDataNameRepository<CustPort>
{
    Task<CustPort?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<CustPort> items)> PageAsync(int page, int size, string? keyword,
        string? portType, CancellationToken ct = default);
    Task<List<int>> FindByNameAsync(string keyword, CancellationToken ct);
    Task ValidateReferencesAsync(CustPort row, DbTransaction tx);
}
