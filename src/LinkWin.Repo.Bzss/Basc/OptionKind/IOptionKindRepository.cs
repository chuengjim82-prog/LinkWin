using System.Data.Common;
using LinkWin.Ent.Bzss.Basc;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Basc;

public partial interface IOptionKindRepository : IRepository
{
    Task<OptionKind?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<OptionKind> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default);
    Task<OptionKind> LockAsync(int id, DbTransaction tx);
    Task<int> NameAreaAsync(DbTransaction tx, OptionKind row);
    Task InsertAsync(OptionKind row, DbTransaction tx);
    Task SaveAsync(OptionKind row, DbTransaction tx, bool created = false);
    Task EnsureEmptyAsync(int id, DbTransaction tx);
}
