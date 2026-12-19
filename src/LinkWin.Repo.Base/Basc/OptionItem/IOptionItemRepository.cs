using System.Data.Common;
using LinkWin.Ent.Base.Basc;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Basc;

public partial interface IOptionItemRepository : IRepository
{
    Task<OptionItem?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<OptionItem> items)> PageAsync(int page, int size, string? keyword, int? kindId = null, CancellationToken ct = default);
    Task<OptionItem> LockAsync(int id, DbTransaction tx);
    Task<int> NameAreaAsync(DbTransaction tx, OptionItem row);
    Task InsertAsync(OptionItem row, DbTransaction tx);
    Task SaveAsync(OptionItem row, DbTransaction tx);
}
