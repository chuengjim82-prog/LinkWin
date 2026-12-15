using System.Data;
using FreeSql;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Auth;

public partial class UserRepository
{
    public async Task<List<(long Id, string? Code, string? Name, bool Granted)>> AppOptionsAsync(long? userId)
    {
        var apps = await Fsql.Select<AppsInfo>().Where(a => !a.IsDeleted)
            .OrderBy(a => a.SortIndex ?? 0).OrderBy(a => a.Id)
            .ToListAsync(a => new { a.Id, a.AppsCode, a.AppsName });
        var granted = new HashSet<long?>();
        if (userId.HasValue)
        {
            var id = userId.Value;
            granted.UnionWith(await Fsql.Select<AppsUser>()
                .Where(x => x.UserId == id && !x.IsDeleted).ToListAsync(x => x.AppsId));
        }
        return apps.Select(a => (a.Id, a.AppsCode, a.AppsName, granted.Contains(a.Id))).ToList();
    }

    public async Task<long> SaveWithAppsAsync(User entity, User? before, long[] appIds)
    {
        using var unit = Fsql.CreateUnitOfWork();
        unit.IsolationLevel = IsolationLevel.Serializable;
        var tx = unit.GetOrBeginTransaction();
        var available = (await Fsql.Select<AppsInfo>().WithTransaction(tx)
            .Where(a => !a.IsDeleted).ToListAsync(a => a.Id)).ToHashSet();
        var selected = appIds.ToHashSet();
        if (!selected.IsSubsetOf(available))
            throw new BusinessException("所选应用已删除或不存在，请重新打开用户表单");

        var now = DateTime.UtcNow;
        if (entity.Id == 0)
        {
            entity.CreatorId = Current.UserId;
            entity.CreatorNic = Current.UserNic;
            entity.CreateTime = now;
            entity.Id = await Fsql.Insert(entity).WithTransaction(tx).ExecuteIdentityAsync();
        }
        else
        {
            entity.UpdaterId = Current.UserId;
            entity.UpdaterNic = Current.UserNic;
            entity.UpdateTime = now;
            var count = await Fsql.Update<User>().WithTransaction(tx).SetSource(entity)
                .Where(u => !u.IsDeleted).ExecuteAffrowsAsync();
            if (count != 1) throw new BusinessException("用户不存在或已删除", 404);
        }

        var userId = entity.Id;
        var rows = await Fsql.Select<AppsUser>().WithTransaction(tx)
            .Where(x => x.UserId == userId && x.AppsId != null)
            .OrderByDescending(x => x.Id).ForUpdate().ToListAsync();
        var changes = new List<(object? Before, AppsUser After)>();
        // 只同步可选应用。保留已有关系的管理员标记和备注，取消时处理所有有效关联。
        foreach (var group in rows.GroupBy(x => x.AppsId!.Value))
        {
            if (!available.Contains(group.Key)) continue;
            var active = group.Where(x => !x.IsDeleted).ToList();
            if (selected.Remove(group.Key))
            {
                if (active.Count > 0) continue;
                var restored = group.First();
                changes.Add((AuditChanges.Copy(restored), restored));
                restored.IsDeleted = false;
                restored.DeleterId = null;
                restored.DeleterNic = null;
                restored.DeleteTime = null;
                // 重新授权仅授予普通访问权限。
                restored.IsAdmin = false;
                restored.UpdaterId = Current.UserId;
                restored.UpdaterNic = Current.UserNic;
                restored.UpdateTime = now;
            }
            else
            {
                foreach (var row in active)
                {
                    changes.Add((AuditChanges.Copy(row), row));
                    row.IsDeleted = true;
                    row.DeleterId = Current.UserId;
                    row.DeleterNic = Current.UserNic;
                    row.DeleteTime = now;
                }
            }
        }
        foreach (var change in changes)
        {
            if (await Fsql.Update<AppsUser>().WithTransaction(tx).SetSource(change.After).ExecuteAffrowsAsync() != 1)
                throw new BusinessException("保存系统授权失败");
        }
        foreach (var appId in selected)
        {
            var row = new AppsUser
            {
                UserId = userId, AppsId = appId, CreatorId = Current.UserId,
                CreatorNic = Current.UserNic, CreateTime = now
            };
            row.Id = await Fsql.Insert(row).WithTransaction(tx).ExecuteIdentityAsync();
            changes.Add((null, row));
        }
        unit.Commit();
        AuditChanges.Record(before, entity);
        foreach (var change in changes) AuditChanges.Record(change.Before, change.After);
        return userId;
    }
}
