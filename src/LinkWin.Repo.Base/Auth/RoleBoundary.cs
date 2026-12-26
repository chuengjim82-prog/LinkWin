using System.Data.Common;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Auth;

// 在角色写事务中读取操作者的有效授权，不使用浏览器提交的身份或权限清单。
internal static class RoleBoundary
{
    private static BusinessException Denied(string message) => new(message, ApiCodes.Forbidden);

    private static async Task<bool> IsSuper(IFreeSql db, DbTransaction? tx, int uid, int app, string action)
    {
        var user = await db.Select<User>().WithTransaction(tx)
            .Where(u => u.Id == uid && u.IsActived && !u.IsDeleted).FirstAsync();
        if (user == null) throw Denied("当前账号不可用");
        if (user.IsAdmin) return true;

        var day = DateTime.Today;
        var access = await db.Select<AppsUser, AppsInfo>().WithTransaction(tx)
            .InnerJoin((a, i) => a.AppsId == i.Id)
            .Where((a, i) => !a.IsDeleted && !i.IsDeleted && a.UserId == uid &&
                (a.BegDate == null || a.BegDate <= day) && (a.EndDate == null || a.EndDate >= day))
            .ToListAsync((a, i) => new { i.Id, i.AppsCode, a.IsAdmin });
        var adminApp = access.FirstOrDefault(a => a.AppsCode == "BASE");
        if (adminApp == null || (app != adminApp.Id && !access.Any(a => a.Id == app && a.IsAdmin)))
            throw Denied("没有目标应用的角色管理资格");

        var rights = await Features(db, tx, uid, adminApp.Id);
        if (!rights.Any(f => f.CrudCode == action)) throw Denied("当前角色管理权限不足或已过期");
        return false;
    }

    private static Task<List<CrudInfo>> Features(IFreeSql db, DbTransaction? tx, int uid, int app)
    {
        var day = DateTime.Today;
        return db.Select<CrudRoleUser, CrudRole, CrudRoleCrud, CrudInfo>().WithTransaction(tx)
            .InnerJoin((u,r,c,f) => u.CrudRoleId == r.Id)
            .InnerJoin((u,r,c,f) => c.CrudRoleId == r.Id)
            .InnerJoin((u,r,c,f) => c.CrudInfoId == f.Id)
            .Where((u,r,c,f) => !u.IsDeleted && u.AuthUserId == uid && !r.IsDeleted && r.IsActived &&
                !c.IsDeleted && !f.IsDeleted && f.AppsId == app && r.AppsId == app &&
                (u.BegDate == null || u.BegDate <= day) && (u.EndDate == null || u.EndDate >= day))
            .ToListAsync((u,r,c,f) => f);
    }

    internal static async Task<HashSet<int>?> Function(IFreeSql db, DbTransaction? tx, int uid, CrudRole role,
        string action, CrudGrantChange? change = null)
    {
        if (await IsSuper(db, tx, uid, role.AppsId, "auth.crud-roles." + action)) return null;
        if (role.IsSystem || role.RoleCode == CrudRole.AppAdminCode)
            throw Denied("仅超级管理员可维护内置角色");
        if (role.Id == 0) return [];
        var id = role.Id;
        if (change?.Members.Any(m => m.UserId == uid) == true ||
            await db.Select<CrudRoleUser>().WithTransaction(tx)
                .AnyAsync(u => u.CrudRoleId == id && u.AuthUserId == uid && !u.IsDeleted))
            throw Denied("不能给自己分配角色或修改自己所属的角色");

        var held = (await Features(db, tx, uid, role.AppsId)).Select(f => f.Id).ToHashSet();
        var existing = await db.Select<CrudRoleCrud>().WithTransaction(tx)
            .Where(c => c.CrudRoleId == id && !c.IsDeleted).ToListAsync(c => c.CrudInfoId);
        if (existing.Concat(change?.Add ?? []).Any(f => !held.Contains(f)))
            throw Denied("角色包含本人未获授权的功能，不能修改或分配该角色");
        return held;
    }

    internal static async Task<HashSet<int>?> Data(IFreeSql db, DbTransaction? tx, int uid, DataRole role,
        string action, int? newMember, int[] resources)
    {
        if (await IsSuper(db, tx, uid, role.AppsId, "auth.data-roles." + action)) return null;
        if (role.IsSystem) throw Denied("仅超级管理员可维护内置角色");
        if (role.Id == 0) return [];
        var id = role.Id;
        if (newMember == uid || await db.Select<DataRoleUser>().WithTransaction(tx)
            .AnyAsync(u => u.DataRoleId == id && u.AuthUserId == uid && !u.IsDeleted))
            throw Denied("不能给自己分配数据角色或修改自己所属的数据角色");

        var existing = await db.Select<DataRoleRule>().WithTransaction(tx)
            .Where(r => r.DataRoleId == id && !r.IsDeleted).ToListAsync(r => r.DataInfoId);
        // 本人、本部门等范围会随接收人变化，不能仅凭相同的范围类型判定可转授。
        var app = role.AppsId;
        var day = DateTime.Today;
        var full = await db.Select<DataRoleUser, DataRole, DataRoleRule, DataInfo>().WithTransaction(tx)
            .InnerJoin((u,r,g,d) => u.DataRoleId == r.Id)
            .InnerJoin((u,r,g,d) => g.DataRoleId == r.Id)
            .InnerJoin((u,r,g,d) => g.DataInfoId == d.Id)
            .Where((u,r,g,d) => !u.IsDeleted && u.AuthUserId == uid && !r.IsDeleted && r.IsActived &&
                !g.IsDeleted && g.IsActived && g.ScopeType == (byte)DataScope.All &&
                !d.IsDeleted && d.DataType == 2 && d.AppsId == app && r.AppsId == app &&
                (u.BegDate == null || u.BegDate <= day) && (u.EndDate == null || u.EndDate >= day))
            .ToListAsync((u,r,g,d) => d.Id);
        if (existing.Concat(resources).Except(full).Any())
            throw Denied("维护该数据角色需要拥有涉及资源的全部数据范围");
        return full.ToHashSet();
    }
}
