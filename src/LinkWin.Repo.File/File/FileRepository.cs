using FreeSql;
using LinkWin.Core.Dtos;
using LinkWin.Ent.File;
using LinkWin.Repository;

namespace LinkWin.Repo.File;

public sealed partial class FileRepository(IFreeSql db) : FileRepositoryBase<FileForm, long>(db), IFileRepository
{
    public async Task<(long Total, List<(FormFileVw File, Bucket? Bucket)> Items)> PageAsync(
        PagedQuery query, int? bucketId, CancellationToken ct)
    {
        var select = Db.Select<FormFileVw, Bucket>()
            .LeftJoin((file, bucket) => file.BucketId == bucket.Id)
            .Where((file, _) => file.IsDeleted == false || file.IsDeleted == null);

        if (bucketId is > 0)
            select = select.Where((file, _) => file.BucketId == bucketId);

        var keyword = query.Keyword?.Trim();
        if (!string.IsNullOrEmpty(keyword))
        {
            select = select.Where((file, _) =>
                (file.FileNameO != null && file.FileNameO.Contains(keyword)) ||
                (file.AppName != null && file.AppName.Contains(keyword)) ||
                (file.OwnerKey != null && file.OwnerKey.Contains(keyword)) ||
                (file.BucketName != null && file.BucketName.Contains(keyword)));
        }

        var total = await select.CountAsync(ct);
        var rows = await select.OrderByDescending((file, _) => file.Id).Page(query.Page, query.Size).ToListAsync((file, bucket) => new { file, bucket }, ct);
        return (total, rows.Select(row => (row.file, (Bucket?)row.bucket)).ToList());
    }

    public Task<FormFileVw?> GetViewAsync(long id, CancellationToken ct) =>
        Db.Select<FormFileVw>().Where(x => x.Id == id && (x.IsDeleted == false || x.IsDeleted == null)).FirstAsync(ct)!;

    public Task<FileForm?> GetAsync(long id, CancellationToken ct) =>
        Db.Select<FileForm>().Where(x => x.Id == id && (x.IsDeleted == false || x.IsDeleted == null)).FirstAsync(ct)!;

    public Task<FileForm?> GetIncludingDeletedAsync(long id, CancellationToken ct = default) =>
        Db.Select<FileForm>(id).FirstAsync(ct)!;

    public Task UpdateAsync(FileForm entity) =>
        UpdateExistingAsync(entity, x => x.IsDeleted == false || x.IsDeleted == null);

    public Task<int> DeleteAsync(long id) => PurgeAsync(id);

    public async Task MarkDeletedAsync(FileForm file, int? userId, string? userNic, FileDeleteTask? task)
    {
        var now = DateTime.UtcNow;
        using var unit = Db.CreateUnitOfWork();
        var tx = unit.GetOrBeginTransaction();
        var count = await Db.Update<FileForm>().WithTransaction(tx)
            .Where(x => x.Id == file.Id && (x.IsDeleted == false || x.IsDeleted == null))
            .Set(x => x.IsDeleted, true)
            .Set(x => x.DeleterId, userId)
            .Set(x => x.DeleterNic, userNic)
            .Set(x => x.DeleteTime, now)
            .ExecuteAffrowsAsync();
        if (count == 0) return;
        if (task != null)
        {
            task.CreateTime = task.NextAttemptUtc = now;
            if (await Db.Insert(task).WithTransaction(tx).ExecuteAffrowsAsync() != 1)
                throw new InvalidOperationException("无法登记文件删除任务");
        }
        unit.Commit();

        var before = AuditChanges.CaptureBefore(file);
        file.IsDeleted = true;
        file.DeleterId = userId;
        file.DeleterNic = userNic;
        file.DeleteTime = now;
        AuditChanges.Record(before, file);
    }
}
