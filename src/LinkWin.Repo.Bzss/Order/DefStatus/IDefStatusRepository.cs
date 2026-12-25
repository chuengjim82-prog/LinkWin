using System.Data.Common;
using LinkWin.Ent.Bzss.Order;
using LinkWin.Repository.Localization;

namespace LinkWin.Repo.Bzss.Order;

public interface IDefStatusRepository : IDataNameRepository<DefStatus>
{
    Task<DefStatus?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<DefStatus> items)> PageAsync(int page, int size, string? keyword, byte? statusLevel, CancellationToken ct = default);
    Task ValidateAsync(DefStatus row, DbTransaction tx);
    Task EnsureEmptyAsync(DefStatus row, DbTransaction tx);
}
