using LinkWin.Ent.Bzss.Basc;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Basc;

public partial interface IOptionItemRepository : IRepository
{
    Task<OptionItem?> GetAsync(long id, CancellationToken ct = default);
    Task<(long total, List<OptionItem> items)> PageAsync(int page, int size, string? keyword, long? kindId = null, CancellationToken ct = default);
    Task<long> InsertAsync(OptionItem entity);
    Task<int> UpdateAsync(OptionItem entity);
    Task<int> SoftDeleteAsync(long id);
}
