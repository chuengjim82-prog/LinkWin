using LinkWin.Dtos.File;

namespace LinkWin.Serv.File;

public interface IBucketService
{
    Task<BucketDto?> GetAsync(int id, CancellationToken ct = default);
    Task<List<BucketDto>> ListAsync(CancellationToken ct = default);
    Task<PagedResult<BucketDto>> PageAsync(PagedQuery query, CancellationToken ct = default);
    Task<int> CreateAsync(BucketSaveDto dto);
    Task UpdateAsync(int id, BucketSaveDto dto);
    Task DeactivateAsync(int id);
    Task SoftDeleteAsync(int id);
    Task DeleteAsync(int id);
}
