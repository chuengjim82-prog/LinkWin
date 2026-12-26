using LinkWin.Core.Dtos;
using LinkWin.Ent.File;

namespace LinkWin.Repo.File;

public sealed class FileAreaRepository(IFreeSql db) : FileRepositoryBase<FileArea, int>(db), IFileAreaRepository
{
    public async Task<(long Total, List<(FileArea Area, Bucket? Bucket)> Items)> PageAsync(
        PagedQuery query, CancellationToken ct)
    {
        var select = Db.Select<FileArea, Bucket>()
            .LeftJoin((area, bucket) => area.BucketId == bucket.Id)
            .Where((area, _) => area.IsDeleted == false || area.IsDeleted == null);
        var keyword = query.Keyword?.Trim();
        if (!string.IsNullOrEmpty(keyword))
        {
            select = select.Where((area, bucket) =>
                (area.AppName != null && area.AppName.Contains(keyword)) ||
                (area.AreaName != null && area.AreaName.Contains(keyword)) ||
                (area.OwnerKey != null && area.OwnerKey.Contains(keyword)) ||
                (area.Remark != null && area.Remark.Contains(keyword)) ||
                (bucket.BucketName != null && bucket.BucketName.Contains(keyword)));
        }

        var total = await select.CountAsync(ct);
        var rows = await select
            .OrderBy((area, _) => area.SortIndex)
            .OrderBy((area, _) => area.Id)
            .Page(query.Page, query.Size)
            .ToListAsync((area, bucket) => new { area, bucket }, ct);
        return (total, rows.Select(row => (row.area, (Bucket?)row.bucket)).ToList());
    }

    public Task<FileArea?> GetAsync(int id, CancellationToken ct = default) =>
        Db.Select<FileArea>(id).FirstAsync(ct)!;

    public Task<FileArea?> FindAsync(int bucketId, string appName, string areaName, string ownerKey, int exceptId = 0) =>
        Db.Select<FileArea>().Where(x => x.Id != exceptId && (x.IsDeleted == false || x.IsDeleted == null)
            && x.BucketId == bucketId && x.AppName == appName && x.AreaName == areaName && x.OwnerKey == ownerKey)
            .FirstAsync()!;

    public Task<List<FileArea>> FindByOwnerAsync(string appName, string areaName, string ownerKey, CancellationToken ct) =>
        Db.Select<FileArea>().Where(x => (x.IsDeleted == false || x.IsDeleted == null)
            && x.AppName == appName && x.AreaName == areaName && x.OwnerKey == ownerKey)
            .Limit(2).ToListAsync(ct);

    public Task<bool> HasFilesAsync(int id) =>
        Db.Select<FileForm>().AnyAsync(x => x.FileAreaId == id && (x.IsDeleted == false || x.IsDeleted == null));

    public Task UpdateAsync(FileArea entity) =>
        UpdateExistingAsync(entity, x => x.IsDeleted == false || x.IsDeleted == null);
}
