using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IConsigneeRepository : IRepository
{
    Task<Consignee?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<Consignee> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default);
    Task<int> InsertWithFilesAsync(Consignee entity, IReadOnlyList<string> attnTypes, bool fromBill = false);
    Task<int> UpdateAsync(Consignee entity, Consignee? before = null);
    Task<int> SoftDeleteAsync(int id);
    Task<List<ConsigneeCr>> ListFilesAsync(IReadOnlyCollection<int> consigneeIds, CancellationToken ct = default);
    Task<ConsigneeCr?> GetFileAsync(int id);
    Task BindFileAsync(ConsigneeCr entity);
}
