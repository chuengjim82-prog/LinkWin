using FreeSql;
using LinkWin.Core.Dtos;
using LinkWin.Core.Entities;

namespace LinkWin.Repository;

public interface ICreatorScope
{
    // null 表示不限制创建人，空数组表示没有可见记录。
    Task<int[]?> ResolveAsync(string app, string feature, CancellationToken ct);
}

public abstract class CreatorScopedRepository<T>(
    IFreeSql db, ICurrentUser current, ICreatorScope scope, string app, string feature)
    : RepositoryBase<T, int>(db, current) where T : class, IAuditEntity<int>, new()
{
    private Task<int[]?> Allowed(CancellationToken ct) => scope.ResolveAsync(app, feature, ct);

    private static void Require(int[]? ids, int creator)
    {
        if (ids != null && !ids.Contains(creator))
            throw new BusinessException("数据不在授权范围内", ApiCodes.Forbidden);
    }

    protected async Task<ISelect<T>> ScopedQueryAsync(CancellationToken ct)
    {
        var ids = await Allowed(ct);
        var query = Repo.Select.Where(x => !x.IsDeleted);
        if (ids == null) return query;
        return ids.Length == 0 ? query.Where("1=0") : query.Where(x => ids.Contains(x.CreatorId));
    }

    protected async Task<T?> GetScopedAsync(int id, CancellationToken ct)
    {
        var ids = await Allowed(ct);
        var row = await GetByIdAsync(id, ct);
        if (row != null) Require(ids, row.CreatorId);
        return row;
    }

    protected async Task RequireCreatorAsync(int creator) => Require(await Allowed(default), creator);

    protected async Task<int> InsertScopedAsync(T row)
    {
        await RequireCreatorAsync(Current.UserId);
        return await InsertEntityAsync(row);
    }

    // 创建人由服务端写入且不可修改。写入时只信任数据库里的创建人。
    private async Task CheckWrite(int id)
    {
        var ids = await Allowed(default);
        if (ids == null) return;
        var row = await GetByIdAsync(id) ?? throw new BusinessException(MessageKeys.RecordNotFound, ApiCodes.NotFound);
        Require(ids, row.CreatorId);
    }

    protected async Task<int> UpdateScopedAsync(T row, T? before)
    {
        await CheckWrite(row.Id);
        return await UpdateEntityAsync(row, before);
    }

    protected async Task<int> DeleteScopedAsync(int id)
    {
        await CheckWrite(id);
        return await SoftDeleteByIdAsync(id);
    }
}
