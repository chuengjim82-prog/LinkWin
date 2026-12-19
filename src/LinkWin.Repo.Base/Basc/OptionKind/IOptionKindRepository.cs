using System.Data.Common;
using LinkWin.Ent.Base.Basc;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Basc;

public partial interface IOptionKindRepository : IRepository
{
    Task<OptionKind?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<OptionKind> items)> PageAsync(int page, int size, string? keyword, int? appsId, CancellationToken ct = default);
    Task ValidateAsync(DbTransaction tx, OptionKind row);
    Task<int?> ResolveAsync(string appCode, string kindCode, CancellationToken ct);
    Task<OptionKind> LockAsync(int id, DbTransaction tx);
    Task<int> NameAreaAsync(DbTransaction tx, OptionKind row);
    Task InsertAsync(OptionKind row, DbTransaction tx);
    Task SaveAsync(OptionKind row, DbTransaction tx, bool created = false);
    Task EnsureEmptyAsync(int id, DbTransaction tx);
}
