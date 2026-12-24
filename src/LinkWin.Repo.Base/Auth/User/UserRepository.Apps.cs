using System.Data;
using LinkWin.Repository.Localization;
using LinkWin.Ent.Base.Basc;
using FreeSql;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Auth;

public partial class UserRepository
{
    public async Task<List<(int Id, string? Code, int NameLtId, bool Granted)>> AppOptionsAsync(int? userId, CancellationToken ct = default)
    {
        var apps = await Fsql.Select<AppsInfo>().Where(a => !a.IsDeleted)
            .OrderBy(a => a.SortIndex ?? 0).OrderBy(a => a.Id)
            .ToListAsync(a => new { a.Id, a.AppsCode, a.NameLtId }, ct);
        var granted = new HashSet<int?>();
        if (userId.HasValue)
        {
            var id = userId.Value;
            granted.UnionWith(await Fsql.Select<AppsUser>()
                .Where(x => x.UserId == id && !x.IsDeleted).ToListAsync(x => x.AppsId, ct));
        }
        return apps.Select(a => (a.Id, a.AppsCode, a.NameLtId, granted.Contains(a.Id))).ToList();
    }

    public async Task<int> SaveWithAppsAsync(User entity, User? before, int[]? appIds, bool setLanguage = true)
    {
        using var unit = Fsql.CreateUnitOfWork();
        unit.IsolationLevel = IsolationLevel.Serializable;
        var tx = unit.GetOrBeginTransaction();
        await LanguageStore.LockAsync(tx, default);
        if (setLanguage && entity.Language is int language)
            await EnsureLanguageAsync(tx, language, default);
        var available = (await Fsql.Select<AppsInfo>().WithTransaction(tx)
            .Where(a => !a.IsDeleted).ToListAsync(a => a.Id)).ToHashSet();
        var selected = (appIds ?? []).ToHashSet();
        if (!selected.IsSubsetOf(available))
            throw new BusinessException("所选应用已删除或不存在，请重新打开用户表单");

        var now = DateTime.UtcNow;
        if (entity.Id == 0)
        {
            entity.CreatorId = Current.UserId;
            entity.CreatorNic = Current.UserNic;
            entity.CreateTime = now;
            entity.Id = checked((int)await Fsql.Insert(entity).WithTransaction(tx).ExecuteIdentityAsync());
        }
        else
        {
            entity.UpdaterId = Current.UserId;
            entity.UpdaterNic = Current.UserNic;
            entity.UpdateTime = now;
            var update = Fsql.Update<User>().WithTransaction(tx).SetSource(entity);
            if (!setLanguage) update.IgnoreColumns(u => u.Language);
            var count = await update.Where(u => !u.IsDeleted).ExecuteAffrowsAsync();
            if (count != 1) throw new BusinessException("用户不存在或已删除", ApiCodes.NotFound);
        }

        var userId = entity.Id;
        if (appIds == null)
        {
            unit.Commit();
            AuditChanges.Record(before, entity);
            return userId;
        }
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
            row.Id = checked((int)await Fsql.Insert(row).WithTransaction(tx).ExecuteIdentityAsync());
            changes.Add((null, row));
        }
        unit.Commit();
        AuditChanges.Record(before, entity);
        foreach (var change in changes) AuditChanges.Record(change.Before, change.After);
        return userId;
    }
    private async Task EnsureLanguageAsync(System.Data.Common.DbTransaction tx, int language, CancellationToken ct)
    {
        if (!await Fsql.Select<Language>().WithTransaction(tx)
            .AnyAsync(x => x.Id == language && !x.IsDeleted && x.IsActived, ct))
            throw new BusinessException("请选择已启用的语言");
    }

    public async Task SetMyLanguageAsync(int? language, CancellationToken ct)
    {
        using var unit = Fsql.CreateUnitOfWork();
        var tx = unit.GetOrBeginTransaction();
        await LanguageStore.LockAsync(tx, ct);
        if (language.HasValue) await EnsureLanguageAsync(tx, language.Value, ct);
        var id = Current.UserId;
        var row = await Fsql.Select<User>().WithTransaction(tx)
            .Where(x => x.Id == id && x.IsActived && !x.IsDeleted).ForUpdate().FirstAsync(ct)
            ?? throw new BusinessException("用户不存在或已停用", ApiCodes.Forbidden);
        var before = AuditChanges.CaptureBefore(row);
        row.Language = language;
        row.UpdaterId = id;
        row.UpdaterNic = Current.UserNic;
        row.UpdateTime = DateTime.UtcNow;
        if (await Fsql.Update<User>().WithTransaction(tx).SetSource(row)
            .UpdateColumns(x => new { x.Language, x.UpdaterId, x.UpdaterNic, x.UpdateTime })
            .ExecuteAffrowsAsync(ct) != 1) throw new BusinessException("保存语言偏好失败");
        unit.Commit();
        AuditChanges.Record(before, row);
    }
}
