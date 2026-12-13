using LinkWin.Ent.Base.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Base;

public partial interface IConsigneeRepository : IRepository
{
    Task<Consignee?> GetAsync(long id);
    Task<(long total, List<Consignee> items)> PageAsync(int page, int size, string? keyword);
    Task<long> InsertWithFilesAsync(Consignee entity, IReadOnlyList<string> attnTypes);
    Task<int> UpdateAsync(Consignee entity);
    Task<int> SoftDeleteAsync(long id);
    Task<List<ConsigneeCr>> ListFilesAsync(IReadOnlyCollection<long> consigneeIds);
    Task<ConsigneeCr?> GetFileAsync(long id);
    Task BindFileAsync(ConsigneeCr entity);
}
