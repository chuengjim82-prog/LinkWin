using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IConsigneeNoRepository : IRepository
{
    Task<ConsigneeNo?> GetAsync(long id, CancellationToken ct = default);
    Task<(long total, List<ConsigneeNoRow> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default);
    Task<long> InsertAsync(ConsigneeNo entity);
    Task<int> UpdateAsync(ConsigneeNo entity, ConsigneeNo? before = null);
    Task<int> SoftDeleteAsync(long id);
    Task<ConsigneeNoRow?> GetWithNamesAsync(long id, CancellationToken ct = default);
}

public sealed class ConsigneeNoRow
{
    public ConsigneeNo Entity { get; set; } = null!;
    public string? ConsigneeName { get; set; }
    public string? CustPortName { get; set; }
}
