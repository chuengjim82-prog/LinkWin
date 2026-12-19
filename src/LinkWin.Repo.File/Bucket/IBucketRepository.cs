using LinkWin.Core.Dtos;
using LinkWin.Ent.File;

namespace LinkWin.Repo.File;

public interface IBucketRepository
{
    Task<Bucket?> GetAsync(int id, CancellationToken ct = default);
    Task<Bucket?> GetIncludingDeletedAsync(int id, CancellationToken ct = default);
    Task<Bucket?> FindByNameAsync(string name);
    Task<List<Bucket>> ListAsync(CancellationToken ct);
    Task<(long Total, List<Bucket> Items)> PageAsync(PagedQuery query, CancellationToken ct);
    Task<bool> NameExistsAsync(string name, int exceptId = 0);
    Task<bool> HasFilesAsync(int id);
    Task<int> InsertAsync(Bucket entity);
    Task UpdateAsync(Bucket entity);
    Task<int> DeleteAsync(int id);
}
