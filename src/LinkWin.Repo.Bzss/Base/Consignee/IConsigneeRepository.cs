using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IConsigneeRepository : IRepository
{
    Task<Consignee?> GetAsync(long id, CancellationToken ct = default);
    Task<(long total, List<Consignee> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default);
    Task<long> InsertWithFilesAsync(Consignee entity, IReadOnlyList<string> attnTypes);
    Task<int> UpdateAsync(Consignee entity, Consignee? before = null);
    Task<int> SoftDeleteAsync(long id);
    Task<List<ConsigneeCr>> ListFilesAsync(IReadOnlyCollection<long> consigneeIds, CancellationToken ct = default);
    Task<ConsigneeCr?> GetFileAsync(long id);
    Task BindFileAsync(ConsigneeCr entity);
}
