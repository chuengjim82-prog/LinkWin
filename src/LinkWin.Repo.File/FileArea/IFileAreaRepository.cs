using LinkWin.Core.Dtos;
using LinkWin.Ent.File;

namespace LinkWin.Repo.File;

public interface IFileAreaRepository
{
    Task<(long Total, List<(FileArea Area, Bucket? Bucket)> Items)> PageAsync(PagedQuery query, CancellationToken ct);
    Task<FileArea?> GetAsync(int id, CancellationToken ct = default);
    Task<FileArea?> FindAsync(int bucketId, string appName, string areaName, string ownerKey, int exceptId = 0);
    Task<List<FileArea>> FindByOwnerAsync(string appName, string areaName, string ownerKey, CancellationToken ct);
    Task<bool> HasFilesAsync(int id);
    Task<int> InsertAsync(FileArea entity);
    Task UpdateAsync(FileArea entity);
}
