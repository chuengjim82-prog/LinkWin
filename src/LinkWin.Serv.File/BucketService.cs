using LinkWin.Core.Dtos;
using LinkWin.Dtos.File;
using LinkWin.Ent.File;
using LinkWin.Repo.File;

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

public class BucketService : IBucketService
{
    private readonly FileRepository _repo;
    private readonly ICurrentOperator _operator;

    public BucketService(FileRepository repo, ICurrentOperator current)
    {
        _repo = repo;
        _operator = current;
    }

    public async Task<BucketDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var entity = await _repo.GetAsync<Bucket>(id, ct);
        return entity == null ? null : Map(entity);
    }

    public async Task<List<BucketDto>> ListAsync(CancellationToken ct = default)
    {
        var items = await _repo.Select<Bucket>().Where(x => x.IsDeleted != true).OrderBy(x => x.SortIndex).OrderBy(x => x.Id).ToListAsync(ct);
        return items.Select(Map).ToList();
    }

    public async Task<PagedResult<BucketDto>> PageAsync(PagedQuery query, CancellationToken ct = default)
    {
        var select = _repo.Select<Bucket>().Where(x => x.IsDeleted != true);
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
        return new PagedResult<BucketDto> { Total = total, Items = items.Select(Map).ToList() };
    }

    public async Task<int> CreateAsync(BucketSaveDto dto)
    {
        var name = RequireName(dto.BucketName);
        var kind = RequireKind(dto.BucketKind);
        var domain = NormalizeDomain(dto.BindDomain);
        var exists = await _repo.Select<Bucket>().Where(x => x.BucketName == name && x.IsDeleted != true).AnyAsync();
        if (exists) throw new BusinessException("存储桶名称已存在");

        var entity = new Bucket
        {
            BucketKind = kind,
            BucketName = name,
            BindDomain = domain,
            SortIndex = dto.SortIndex,
            Remark = NormalizeRemark(dto.Remark),
            IsActived = dto.IsActived ?? true,
            IsDeleted = false
        };
        StampCreate(entity);
        var id = await _repo.InsertAsync(entity);
        return (int)id;
    }

    public async Task UpdateAsync(int id, BucketSaveDto dto)
    {
        var entity = await _repo.GetAsync<Bucket>(id) ?? throw new BusinessException("存储桶不存在", ApiCodes.NotFound);
        var name = RequireName(dto.BucketName);
        var kind = RequireKind(dto.BucketKind);
        var duplicated = await _repo.Select<Bucket>()
            .Where(x => x.Id != id && x.BucketName == name && x.IsDeleted != true)
            .AnyAsync();
        if (duplicated) throw new BusinessException("存储桶名称已存在");
        entity.BucketKind = kind;
        entity.BucketName = name;
        entity.BindDomain = NormalizeDomain(dto.BindDomain);
        entity.SortIndex = dto.SortIndex;
        entity.Remark = NormalizeRemark(dto.Remark);
        if (dto.IsActived.HasValue) entity.IsActived = dto.IsActived;
        StampUpdate(entity);
        await _repo.UpdateAsync(entity);
    }

    public async Task DeactivateAsync(int id)
    {
        var entity = await _repo.GetAsync<Bucket>(id) ?? throw new BusinessException("存储桶不存在", ApiCodes.NotFound);
        if (entity.IsDeleted == true) throw new BusinessException("存储桶已删除", ApiCodes.NotFound);
        entity.IsActived = false;
        StampUpdate(entity);
        await _repo.UpdateAsync(entity);
    }

    public async Task SoftDeleteAsync(int id)
    {
        var entity = await _repo.GetAsync<Bucket>(id) ?? throw new BusinessException("存储桶不存在", ApiCodes.NotFound);
        StampDelete(entity);
        await _repo.UpdateAsync(entity);
    }

    public async Task DeleteAsync(int id)
    {
        var used = await _repo.Select<FileForm, FileArea>()
            .InnerJoin((file, area) => file.FileAreaId == area.Id)
            .Where((file, area) => area.BucketId == id && file.IsDeleted != true)
            .AnyAsync();
        if (used) throw new BusinessException("存储桶下仍有文件，不能物理删除");
        var rows = await _repo.DeleteAsync<Bucket>(id);
        if (rows == 0) throw new BusinessException("存储桶不存在", ApiCodes.NotFound);
    }

    public static string RequireName(string? name)
    {
        var value = name?.Trim() ?? "";
        if (value.Length is < 2 or > 50) throw new BusinessException("存储桶名称长度为 2 到 50 个字符");
        return value;
    }

    public static string RequireKind(string? kind)
    {
        var value = kind?.Trim() ?? "";
        if (value.Equals("Local", StringComparison.OrdinalIgnoreCase) || value == "本地") return "Local";
        if (value.Equals("Aliyun", StringComparison.OrdinalIgnoreCase) || value.Equals("oss", StringComparison.OrdinalIgnoreCase) || value == "阿里云") return "Aliyun";
        if (value.Equals("Tencent", StringComparison.OrdinalIgnoreCase) || value.Equals("cos", StringComparison.OrdinalIgnoreCase) || value == "腾讯云") return "Tencent";
        throw new BusinessException("存储类型无效，请选择本地、阿里云或腾讯云");
    }

    private static bool MatchesKind(string keyword, params string[] tokens) =>
        keyword.Length >= 2 && tokens.Any(token => token.Contains(keyword, StringComparison.OrdinalIgnoreCase));

    private static string? NormalizeRemark(string? remark)
    {
        var value = remark?.Trim();
        if (string.IsNullOrEmpty(value)) return null;
        if (GbkLength(value) > 250) throw new BusinessException("备注不能超过 250 个字节");
        return value;
    }

    private static int GbkLength(string value)
    {
        var size = 0;
        foreach (var c in value) size += c <= 0x7f ? 1 : 2;
        return size;
    }

    private static string? NormalizeDomain(string? domain)
    {
        var value = domain?.Trim();
        if (string.IsNullOrEmpty(value)) throw new BusinessException("请填写绑定域名");
        if (value.Length > 100) throw new BusinessException("绑定域名不能超过 100 个字符");
        return value;
    }

    private void StampCreate(Bucket entity)
    {
        entity.CreatorId = _operator.UserId;
        entity.CreatorNic = FitNic(_operator.UserNic);
        entity.CreateTime = DateTime.UtcNow;
    }

    private void StampUpdate(Bucket entity)
    {
        entity.UpdaterId = _operator.UserId;
        entity.UpdaterNic = FitNic(_operator.UserNic);
        entity.UpdateTime = DateTime.UtcNow;
    }

    private void StampDelete(Bucket entity)
    {
        entity.IsDeleted = true;
        entity.DeleterId = _operator.UserId;
        entity.DeleterNic = FitNic(_operator.UserNic);
        entity.DeleteTime = DateTime.UtcNow;
    }

    private static string FitNic(string? nic)
    {
        var value = nic?.Trim() ?? "";
        return value.Length <= 64 ? value : value[..64];
    }

    private static BucketDto Map(Bucket entity) => new()
    {
        Id = entity.Id,
        BucketKind = entity.BucketKind,
        BucketName = entity.BucketName,
        BindDomain = entity.BindDomain,
        SortIndex = entity.SortIndex,
        Remark = entity.Remark,
        IsActived = entity.IsActived,
        IsDeleted = entity.IsDeleted,
        CreatorId = entity.CreatorId,
        CreatorNic = entity.CreatorNic,
        CreateTime = entity.CreateTime,
        UpdaterId = entity.UpdaterId,
        UpdaterNic = entity.UpdaterNic,
        UpdateTime = entity.UpdateTime,
        DeleterId = entity.DeleterId,
        DeleterNic = entity.DeleterNic,
        DeleteTime = entity.DeleteTime
    };
}
