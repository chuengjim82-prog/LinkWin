using System.Data.Common;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IFeeItemXRepository : IRepository
{
    Task<FeeItemX?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<FeeItemX> items)> PageAsync(int page, int size, string? keyword, int? servKindId, int? servTypeId, long? servItemId = null, CancellationToken ct = default);
    Task<T> RunAsync<T>(Func<DbTransaction, Task<T>> work);
    Task<FeeItemX?> LockAsync(int id, DbTransaction tx);
    Task<(Serv1Kind? Kind, Serv2Type? Type, Serv4Item? Service, List<FeeItem> Fees)> LockReferencesAsync(int kindId, int typeId, int serviceId, int[] feeIds, DbTransaction tx);
    Task<bool> ExistsAsync(FeeItemX row, int[] feeIds, DbTransaction tx);
    Task PersistAsync(FeeItemX row, DbTransaction tx);
    Task<int> SoftDeleteAsync(int id);
}
