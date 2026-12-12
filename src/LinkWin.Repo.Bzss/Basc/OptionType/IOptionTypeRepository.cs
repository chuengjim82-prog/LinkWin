using LinkWin.Ent.Bzss.Basc;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Basc;

public partial interface IOptionTypeRepository : IRepository
{
    Task<OptionType?> GetAsync(long id);
    Task<(long total, List<OptionType> items)> PageAsync(int page, int size, string? keyword);
    Task<long> InsertAsync(OptionType entity);
    Task<int> UpdateAsync(OptionType entity);
    Task<int> SoftDeleteAsync(long id);
}
