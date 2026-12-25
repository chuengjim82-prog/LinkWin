using System.Data.Common;
using LinkWin.Ent.Base.Basc;
using LinkWin.Repository.Localization;

namespace LinkWin.Repo.Base.Basc;

public partial interface IOptionKindRepository : IDataNameRepository<OptionKind>
{
    Task<OptionKind?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<OptionKind> items)> PageAsync(int page, int size, string? keyword, int? appsId, CancellationToken ct = default);
    Task ValidateAsync(DbTransaction tx, OptionKind row);
    Task<int?> ResolveAsync(string appCode, string kindCode, CancellationToken ct);
    Task EnsureEmptyAsync(int id, DbTransaction tx);
}
