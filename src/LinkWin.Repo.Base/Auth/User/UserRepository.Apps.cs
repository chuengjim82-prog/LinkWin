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
    public async Task<List<(int Id, string? Code, int NameLtId, string? NameLtCn, AppsUser? Grant)>> AppOptionsAsync(int? userId, CancellationToken ct = default)
    {
        var apps = await Fsql.Select<AppsInfo>().Where(a => !a.IsDeleted)
            .OrderBy(a => a.SortIndex ?? 0).OrderBy(a => a.Id)
            .ToListAsync(a => new { a.Id, a.AppsCode, a.NameLtId, a.NameLtCn }, ct);
        var granted = new Dictionary<int,AppsUser>();
        if (userId.HasValue)
        {
            var id = userId.Value;
            var rows = await Fsql.Select<AppsUser>().Where(x => x.UserId == id && !x.IsDeleted && x.AppsId != null)
                .OrderByDescending(x => x.Id).ToListAsync(ct);
            foreach (var row in rows) granted.TryAdd(row.AppsId!.Value, row);
        }
        return apps.Select(a => (a.Id, a.AppsCode, a.NameLtId, a.NameLtCn, granted.GetValueOrDefault(a.Id))).ToList();
    }

    public async Task<int> SaveWithAppsAsync(User entity, User? before, int[]? appIds, bool setLanguage = true, int? employeeId = null, AppAccess[]? grants = null)
    {
        using var unit = Fsql.CreateUnitOfWork();
        unit.IsolationLevel = IsolationLevel.Serializable;
        var tx = unit.GetOrBeginTransaction();
        await LanguageStore.LockAsync(tx, default, useCurrentDatabase: true);
        var super = await Fsql.Select<User>().WithTransaction(tx)
            .AnyAsync(u => u.Id == Current.UserId && u.IsActived && !u.IsDeleted && u.IsAdmin);
        if (!super && (entity.IsAdmin || grants is { Length: > 0 } || appIds is { Length: > 0 }
            || (entity.Id != 0 && (grants != null || appIds != null))))
            throw new BusinessException("管理员身份及应用授权须由超级管理员维护", ApiCodes.Forbidden);
        if (setLanguage && entity.Language is int language)
            await EnsureLanguageAsync(tx, language, default);
        var available = (await Fsql.Select<AppsInfo>().WithTransaction(tx)
            .Where(a => !a.IsDeleted).ToListAsync(a => a.Id)).ToHashSet();
        if (grants != null && (appIds != null || grants.Any(g => g == null) || grants.DistinctBy(g => g.AppsId).Count() != grants.Length))
            throw new BusinessException("应用授权重复，请刷新后重试");
        var selected = grants?.Select(g => g.AppsId).ToHashSet() ?? (appIds ?? []).ToHashSet();
        var changes = new List<(object? Before,object After)>();
        entity.UserName = entity.UserName.Trim();
        var hasEmail = entity.Email.Length > 0;
        if (entity.UserName.Length == 0 || await Fsql.Select<User>().WithTransaction(tx)
            .AnyAsync(u => !u.IsDeleted && u.Id != entity.Id &&
                (u.UserName == entity.UserName || (hasEmail && u.Email == entity.Email))))
            throw new BusinessException("用户名为空或用户名、邮箱已被使用");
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
            var stored = await Fsql.Select<User>().WithTransaction(tx).Where(u => u.Id == entity.Id && !u.IsDeleted)
                .ForUpdate().FirstAsync() ?? throw new BusinessException("用户已删除");
            if (stored.UpdateTime != entity.UpdateTime) throw new BusinessException("用户已变更，请刷新后重试");
            if (!super && (stored.IsAdmin || stored.Password != entity.Password ||
                await Fsql.Select<AppsUser>().WithTransaction(tx)
                    .AnyAsync(a => a.UserId == stored.Id && !a.IsDeleted && a.IsAdmin)))
                throw new BusinessException("无权修改管理员或重置密码", ApiCodes.Forbidden);
            if (stored.IsAdmin && stored.IsActived && (!entity.IsAdmin || !entity.IsActived))
                await AccountAccess.ProtectAdmin(Fsql,tx,entity.Id);
            if (!entity.IsActived || stored.Password != entity.Password || stored.IsAdmin != entity.IsAdmin)
                await AccountAccess.Revoke(Fsql,tx,entity.Id);
            entity.UpdaterId = Current.UserId;
            entity.UpdaterNic = Current.UserNic;
            entity.UpdateTime = now;
            var update = Fsql.Update<User>().WithTransaction(tx).SetSource(entity);
            if (setLanguage) update.IgnoreColumns(u => new { u.AvatarId, u.TimeZone });
            else update.IgnoreColumns(u => new { u.Language, u.AvatarId, u.TimeZone });
            var count = await update.Where(u => !u.IsDeleted).ExecuteAffrowsAsync();
            if (count != 1) throw new BusinessException("用户不存在或已删除", ApiCodes.NotFound);
        }

        var userId = entity.Id;
        if (employeeId.HasValue) await AccountAccess.Relink(Fsql,tx,Current,userId,employeeId.Value,changes);
        if (grants != null || appIds != null)
        {
            var active = await Fsql.Select<AppsUser>().WithTransaction(tx)
                .Where(x => x.UserId == userId && x.AppsId != null && !x.IsDeleted).ToListAsync();
            var existing = active.Select(x => x.AppsId!.Value).ToHashSet();
            foreach (var appId in existing.Union(selected).Where(available.Contains))
            {
                if (grants == null && existing.Contains(appId) && selected.Contains(appId)) continue;
                var grant = selected.Contains(appId)
                    ? grants?.Single(g => g.AppsId == appId) ?? new AppAccess(appId,false,null,null) : null;
                await AccountAccess.SetGrant(Fsql,tx,Current,userId,appId,grant,true,changes);
            }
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
