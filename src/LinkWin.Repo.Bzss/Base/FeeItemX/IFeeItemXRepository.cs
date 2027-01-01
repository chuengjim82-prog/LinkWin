using System.Data.Common;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IFeeItemXRepository : IRepository
{
    Task<FeeItemX?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<FeeItemX> items)> PageAsync(int page, int size, string? keyword, int? servKindId, int? servTypeId, long? servItemId = null, CancellationToken ct = default);
    Task<T> RunAsync<T>(Func<DbTransaction, Task<T>> work);
    Task<(FeeItemX? Row, List<FeeItemXs> Links)> LockAsync(int id, DbTransaction tx);
    Task<(Serv1Kind? Kind, List<Serv2Type> Types, Serv4Item? Service, List<FeeItem> Fees)> LockReferencesAsync(int kindId, int[] typeIds, int serviceId, int[] feeIds, DbTransaction tx);
    Task<bool> ExistsAsync(int servKindId, int[] feeIds, int excludeId, DbTransaction tx);
    Task<Dictionary<int, int[]>> TypeIdsAsync(int[] ids, CancellationToken ct = default);
    Task<Action> PersistAsync(FeeItemX row, List<FeeItemXs> previous, int[] typeIds, DbTransaction tx);
    Task<int> SoftDeleteAsync(int id);
}
