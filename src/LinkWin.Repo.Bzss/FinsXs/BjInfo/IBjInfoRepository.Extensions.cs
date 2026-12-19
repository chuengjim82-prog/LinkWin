using LinkWin.Ent.Bzss.FinsXs;

namespace LinkWin.Repo.Bzss.FinsXs;

public partial interface IBjInfoRepository
{
    Task<(long total, List<BjInfo> items)> SearchAsync(int page, int size, BjInfoSearchFilter filter, CancellationToken ct = default);
}
