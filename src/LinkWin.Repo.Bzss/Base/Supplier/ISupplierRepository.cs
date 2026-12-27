using System.Data.Common;
using LinkWin.Core.Localization;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface ISupplierRepository : IRepository
{
    Task<Supplier?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<Supplier> items)> PageAsync(int page, int size, string? keyword, int[]? ids = null, string? suppType = null, CancellationToken ct = default);
    Task<List<SupplierType>> TypesAsync(int[] ids, CancellationToken ct);
    Task<Supplier> PrepareAsync(int? id, DbTransaction tx);
    Task<int> NameAreaAsync(DbTransaction tx, Supplier row);
    Task InsertAsync(Supplier row, DbTransaction tx);
    Task SaveAsync(Supplier row, DbTransaction tx);
    Task ReplaceTypesAsync(int id, string[] types, DbTransaction tx);
    Task<Action> DeleteNamedAsync(int id, ILanguageWriteSession session);
}
