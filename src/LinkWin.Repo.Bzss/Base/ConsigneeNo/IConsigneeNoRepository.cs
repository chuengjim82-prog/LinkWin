using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IConsigneeNoRepository : IRepository
{
    Task<ConsigneeNo?> GetAsync(long id);
    Task<(long total, List<ConsigneeNo> items)> PageAsync(int page, int size, string? keyword);
    Task<long> InsertAsync(ConsigneeNo entity);
    Task<int> UpdateAsync(ConsigneeNo entity, ConsigneeNo? before = null);
    Task<int> SoftDeleteAsync(long id);
    Task<Dictionary<long, string>> ConsigneeNamesAsync(IReadOnlyCollection<long> ids);
    Task<Dictionary<long, string>> CustPortNamesAsync(IReadOnlyCollection<long> ids);
}
