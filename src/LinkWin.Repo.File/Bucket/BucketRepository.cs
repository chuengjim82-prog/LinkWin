using FreeSql;
using LinkWin.Core.Dtos;
using LinkWin.Ent.File;

namespace LinkWin.Repo.File;

public sealed class BucketRepository(IFreeSql db) : FileRepositoryBase<Bucket, int>(db), IBucketRepository
{
    private ISelect<Bucket> Active() => Db.Select<Bucket>().Where(x => x.IsDeleted == false || x.IsDeleted == null);

    public Task<Bucket?> GetAsync(int id, CancellationToken ct = default) =>
        Active().Where(x => x.Id == id).FirstAsync(ct)!;

    public Task<Bucket?> GetIncludingDeletedAsync(int id, CancellationToken ct = default) =>
        Db.Select<Bucket>(id).FirstAsync(ct)!;

    public Task<Bucket?> FindByNameAsync(string name) =>
        Active().Where(x => x.BucketName == name).FirstAsync()!;

    public Task<bool> NameExistsAsync(string name, int exceptId = 0) =>
        Active().AnyAsync(x => x.Id != exceptId && x.BucketName == name);

    public Task<List<Bucket>> ListAsync(CancellationToken ct) =>
        Active().OrderBy(x => x.SortIndex).OrderBy(x => x.Id).ToListAsync(ct);

    public async Task<(long Total, List<Bucket> Items)> PageAsync(PagedQuery query, CancellationToken ct)
    {
        var select = Active();
        var keyword = query.Keyword?.Trim();
        if (!string.IsNullOrEmpty(keyword))
        {
            var matchLocal = MatchesKind(keyword, "Local", "本地");
            var matchAliyun = MatchesKind(keyword, "Aliyun", "阿里云", "oss");
            var matchTencent = MatchesKind(keyword, "Tencent", "腾讯云", "cos");
            select = select.Where(x =>
                (x.BucketName != null && x.BucketName.Contains(keyword)) ||
                (x.BindDomain != null && x.BindDomain.Contains(keyword)) ||
                (x.Remark != null && x.Remark.Contains(keyword)) ||
                (x.BucketKind != null && x.BucketKind.Contains(keyword)) ||
                (x.CreatorNic != null && x.CreatorNic.Contains(keyword)) ||
                (x.UpdaterNic != null && x.UpdaterNic.Contains(keyword)) ||
                (matchLocal && x.BucketKind == "Local") ||
                (matchAliyun && x.BucketKind == "Aliyun") ||
                (matchTencent && x.BucketKind == "Tencent"));
        }

        var total = await select.CountAsync(ct);
        var items = await select.OrderBy(x => x.SortIndex).OrderBy(x => x.Id).Page(query.Page, query.Size).ToListAsync(ct);
        return (total, items);
    }

    private static bool MatchesKind(string keyword, params string[] tokens) =>
        keyword.Length >= 2 && tokens.Any(token => token.Contains(keyword, StringComparison.OrdinalIgnoreCase));

    public Task UpdateAsync(Bucket entity) =>
        UpdateExistingAsync(entity, x => x.IsDeleted == false || x.IsDeleted == null);

    public Task<bool> HasFilesAsync(int id) =>
        Db.Select<FileForm, FileArea>()
            .InnerJoin((file, area) => file.FileAreaId == area.Id)
            .Where((file, area) => area.BucketId == id && (file.IsDeleted == false || file.IsDeleted == null))
            .AnyAsync();

    public Task<int> DeleteAsync(int id) => PurgeAsync(id);
}
