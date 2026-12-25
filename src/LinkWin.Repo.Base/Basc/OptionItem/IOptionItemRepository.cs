using LinkWin.Ent.Base.Basc;
using LinkWin.Repository.Localization;

namespace LinkWin.Repo.Base.Basc;

public partial interface IOptionItemRepository : IDataNameRepository<OptionItem>
{
    Task<OptionItem?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<OptionItem> items)> PageAsync(int page, int size, string? keyword, int? kindId = null, CancellationToken ct = default);
}
