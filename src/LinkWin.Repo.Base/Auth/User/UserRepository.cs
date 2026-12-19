using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Auth;

public partial class UserRepository : RepositoryBase<User, int>, IUserRepository
{
    public UserRepository(
        [FromKeyedServices(DbKeys.Base)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<User?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);
    public Task<int> InsertAsync(User entity) => InsertEntityAsync(entity);
    public async Task<int> UpdateAsync(User entity, User? before = null)
    {
        // 密码等局部更新不得用旧快照覆盖用户刚切换的语言。偏好只由专用入口写入。
        entity.UpdaterId = Current.UserId;
        entity.UpdaterNic = Current.UserNic;
        entity.UpdateTime = DateTime.UtcNow;
        var count = await Fsql.Update<User>().SetSource(entity).IgnoreColumns(x => x.Language)
            .Where(x => !x.IsDeleted).ExecuteAffrowsAsync();
        if (count > 0) AuditChanges.Record(before, entity);
        return count;
    }
    public async Task<int> SoftDeleteAsync(int id)
    {
        // 锁定目标行，确保检查用户名和执行软删除期间账号不会被改名。
        using var unit = Fsql.CreateUnitOfWork();
        var tx = unit.GetOrBeginTransaction();
        var user = await Fsql.Select<User>().WithTransaction(tx)
            .Where(u => u.Id == id && !u.IsDeleted).ForUpdate().FirstAsync();
        if (user == null) return 0;
        if (string.Equals(user.UserName.Trim(), "admin", StringComparison.OrdinalIgnoreCase))
            throw new BusinessException("不允许删除 admin 用户", ApiCodes.Forbidden);

        var before = AuditChanges.Copy(user);
        user.IsDeleted = true;
        user.DeleterId = Current.UserId;
        user.DeleterNic = Current.UserNic;
        user.DeleteTime = DateTime.UtcNow;
        var count = await Fsql.Update<User>().WithTransaction(tx).SetSource(user)
            .Where(u => !u.IsDeleted)
            .UpdateColumns(u => new { u.IsDeleted, u.DeleterId, u.DeleterNic, u.DeleteTime })
            .ExecuteAffrowsAsync();
        unit.Commit();
        if (count > 0) AuditChanges.Record(before, user);
        return count;
    }

    public async Task<(long total, List<User> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where(x => (x.UserName != null && x.UserName.Contains(kw)) || (x.NickName != null && x.NickName.Contains(kw)) || (x.Phone != null && x.Phone.Contains(kw)) || (x.Email != null && x.Email.Contains(kw)) || (x.Remark != null && x.Remark.Contains(kw)));
        }
        var total = await select.CountAsync(ct);
        var items = await select.OrderByDescending(x => x.CreateTime).OrderByDescending(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }

}
