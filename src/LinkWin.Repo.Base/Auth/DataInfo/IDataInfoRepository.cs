using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Auth;

public partial interface IDataInfoRepository : IRepository
{
    Task<DataInfo?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<DataInfo> items)> PageAsync(int page, int size, string? keyword, bool all = false, CancellationToken ct = default);
}
