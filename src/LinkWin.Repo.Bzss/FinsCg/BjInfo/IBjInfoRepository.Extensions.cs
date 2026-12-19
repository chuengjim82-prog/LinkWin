using LinkWin.Ent.Bzss.FinsCg;

namespace LinkWin.Repo.Bzss.FinsCg;

public partial interface IBjInfoRepository
{
    Task<(long total, List<BjInfo> items)> SearchAsync(int page, int size, BjInfoSearchFilter filter, CancellationToken ct = default);
}
