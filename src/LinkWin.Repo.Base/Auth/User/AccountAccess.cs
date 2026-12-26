using System.Data.Common;
using FreeSql;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Auth;

public static class AccountAccess
{
    public static async Task ProtectAdmin(IFreeSql db, DbTransaction tx, int id)
    {
        if (!await db.Select<User>().WithTransaction(tx).AnyAsync(u => u.Id != id && u.IsAdmin && u.IsActived && !u.IsDeleted))
            throw new BusinessException("必须保留至少一个启用的超级管理员");
    }

    public static Task<int> Revoke(IFreeSql db, DbTransaction tx, int id) =>
        db.Update<AccountSession>().WithTransaction(tx).Where(s => s.UserId == id && !s.IsRevoked)
            .Set(s => s.IsRevoked, true).Set(s => s.RevokedTime, DateTime.UtcNow).ExecuteAffrowsAsync();

    public static async Task Relink(IFreeSql db, DbTransaction tx, ICurrentUser current, int uid, int empId,
        List<(object? Before, object After)> changes)
    {
        var rows = await db.Select<Employee>().WithTransaction(tx).Where(e => !e.IsDeleted &&
            (e.AuthUserId == uid || e.Id == empId)).ForUpdate().ToListAsync();
        if (empId != 0 && !rows.Any(e => e.Id == empId && (e.AuthUserId == 0 || e.AuthUserId == uid)))
            throw new BusinessException("员工不存在或已关联其他账号");
        foreach (var row in rows.OrderBy(e => e.Id == empId))
        {
            var next = row.Id == empId ? uid : 0;
            if (row.AuthUserId == next) continue;
            changes.Add((AuditChanges.Copy(row),row));
            row.AuthUserId = next;
            row.UpdaterId = current.UserId;
            row.UpdaterNic = current.UserNic;
            row.UpdateTime = DateTime.UtcNow;
            await db.Update<Employee>().WithTransaction(tx).SetSource(row)
                .UpdateColumns(e => new {e.AuthUserId,e.UpdaterId,e.UpdaterNic,e.UpdateTime}).ExecuteAffrowsAsync();
        }
    }

    public static async Task SetGrant(IFreeSql db, DbTransaction tx, ICurrentUser current, int uid, int appId,
        AppAccess? grant, bool super, List<(object? Before,object After)> changes, AppsUser? legacy = null,
        bool? expectedGranted = null)
    {
        var rows = await db.Select<AppsUser>().WithTransaction(tx)
            .Where(a => a.AppsId == appId && a.UserId == uid && !a.IsDeleted).ForUpdate().ToListAsync();
        if (!super && (uid == current.UserId || grant?.IsAdmin == true || rows.Any(x => x.IsAdmin)))
            throw new BusinessException("只能管理其他普通用户的访问权限", ApiCodes.Forbidden);
        if (expectedGranted.HasValue && expectedGranted.Value != (rows.Count > 0))
            throw new BusinessException("应用授权已发生变化，请刷新列表后重试", ApiCodes.Conflict);
        if (grant?.EndDate?.Date < grant?.BegDate?.Date) throw new BusinessException("授权结束日期不能早于开始日期");
        if (grant?.IsAdmin == true || rows.Any(x => x.IsAdmin))
            await SyncAdmin(db, tx, current, uid, appId, grant, changes);
        var now = DateTime.UtcNow;
        var first = rows.FirstOrDefault();
        foreach (var row in rows)
        {
            var before = AuditChanges.Copy(row);
            if (grant != null && row == first)
            {
                if (row.IsAdmin == grant.IsAdmin && row.BegDate == grant.BegDate?.Date && row.EndDate == grant.EndDate?.Date
                    && (legacy == null || row.Remark == legacy.Remark)) continue;
                if (legacy != null) row.Remark = legacy.Remark;
                row.IsAdmin = grant.IsAdmin;
                row.BegDate = grant.BegDate?.Date;
                row.EndDate = grant.EndDate?.Date;
                row.UpdaterId = current.UserId;
                row.UpdaterNic = current.UserNic;
                row.UpdateTime = now;
            }
            else
            {
                row.IsDeleted = true;
                row.DeleterId = current.UserId;
                row.DeleterNic = current.UserNic;
                row.DeleteTime = now;
            }
            await db.Update<AppsUser>().WithTransaction(tx).SetSource(row).ExecuteAffrowsAsync();
            changes.Add((before,row));
        }
        if (first != null || grant == null) return;
        var added = new AppsUser { Remark=legacy?.Remark, AppsId=appId, UserId=uid, IsAdmin=grant.IsAdmin,
            BegDate=grant.BegDate?.Date, EndDate=grant.EndDate?.Date, CreatorId=current.UserId,
            CreatorNic=current.UserNic, CreateTime=now };
        added.Id = checked((int)await db.Insert(added).WithTransaction(tx).ExecuteIdentityAsync());
        changes.Add((null,added));
    }

    private static async Task SyncAdmin(IFreeSql db, DbTransaction tx, ICurrentUser actor, int uid,
        int appId, AppAccess? grant, List<(object? Before, object After)> changes)
    {
        var roles = await db.Select<CrudRole>().WithTransaction(tx)
            .Where(r => r.AppsId == appId && !r.IsDeleted && r.RoleCode == CrudRole.AppAdminCode)
            .ForUpdate().ToListAsync();
        if (roles.Count != 1 || !roles[0].IsSystem || (grant?.IsAdmin == true && !roles[0].IsActived))
            throw new BusinessException("请先检查该应用的内置系统管理员角色");
        var roleId = roles[0].Id;
        var members = await db.Select<CrudRoleUser>().WithTransaction(tx)
            .Where(m => !m.IsDeleted && m.CrudRoleId == roleId && m.AuthUserId == uid)
            .OrderBy(m => m.Id).ForUpdate().ToListAsync();
        var keep = grant?.IsAdmin == true ? members.FirstOrDefault() : null;
        foreach (var row in members.Where(m => m != keep))
            await FunctionWrites.Apply(db, actor, tx, row, true, changes, syncAdmin: true);
        if (grant?.IsAdmin != true) return;
        if (keep != null && keep.BegDate == grant.BegDate?.Date && keep.EndDate == grant.EndDate?.Date) return;
        await FunctionWrites.Apply(db, actor, tx, new CrudRoleUser
        {
            Id = keep?.Id ?? 0, CrudRoleId = roleId, AuthUserId = uid,
            BegDate = grant.BegDate?.Date, EndDate = grant.EndDate?.Date
        }, false, changes, syncAdmin: true);
    }
}
