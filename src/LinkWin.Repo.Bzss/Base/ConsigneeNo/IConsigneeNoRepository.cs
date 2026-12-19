using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IConsigneeNoRepository : IRepository
{
    Task<ConsigneeNo?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<ConsigneeNoRow> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default);
    Task<int> InsertAsync(ConsigneeNo entity);
    Task<int> UpdateAsync(ConsigneeNo entity, ConsigneeNo? before = null);
    Task<int> SoftDeleteAsync(int id);
    Task<ConsigneeNoRow?> GetWithNamesAsync(int id, CancellationToken ct = default);
}

public sealed class ConsigneeNoRow
{
    public ConsigneeNo Entity { get; set; } = null!;
    public string? ConsigneeName { get; set; }
    public string? CustPortName { get; set; }
}
