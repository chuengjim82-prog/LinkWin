using FreeSql;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Base.Auth;
using LinkWin.Ent.Base.Base;
using LinkWin.Repository;
using LinkWin.Repository.Localization;

namespace LinkWin.Repo.Base.Auth;

public record UserLinks(int UserId, int EmployeeId, string? EmployeeName, string? CompanyName, int? DepartmentText,
    List<(string? Code,int TextId)> Apps);

public partial interface IUserRepository
{
    Task<List<UserLinks>> Links(int[] ids, CancellationToken ct);
    Task<object> Members(int appId, bool super, CancellationToken ct);
    Task SetMember(int appId, int uid, AppAccess? access);
    Task SetMembers(int appId, int[] userIds, AppAccess? access, CancellationToken ct);
    Task<object> Sessions(Guid current, CancellationToken ct);
    Task Disconnect(long id, Guid current);
}

public partial class UserRepository
{
    public async Task<List<UserLinks>> Links(int[] ids, CancellationToken ct)
    {
        if (ids.Length == 0) return [];
        var day = DateTime.Today;
        var employees = await Fsql.Select<Employee>().Where(e => !e.IsDeleted && ids.Contains(e.AuthUserId)).ToListAsync(ct);
        var empIds = employees.Select(e => e.Id).ToArray();
        var companyIds = employees.Select(e => e.CompanyId).ToArray();
        var companies = await Fsql.Select<Company>().Where(c => !c.IsDeleted && companyIds.Contains(c.Id))
            .ToListAsync(c => new {c.Id,c.CnName,c.EnName},ct);
        var positions = await Fsql.Select<DeptEmpl>().Where(a => !a.IsDeleted && a.IsActived && a.IsPrimary && empIds.Contains(a.EmpId)
            && (a.BegDate == null || a.BegDate <= day) && (a.EndDate == null || a.EndDate >= day)).ToListAsync(ct);
        var deptIds = positions.Select(p => p.DeptId).ToArray();
        var depts = await Fsql.Select<Department>().Where(d => !d.IsDeleted && d.IsActived && deptIds.Contains(d.Id)).ToListAsync(ct);
        var access = await Fsql.Select<AppsUser>().Where(a => !a.IsDeleted && a.UserId != null && ids.Contains(a.UserId.Value)
            && (a.BegDate == null || a.BegDate <= day) && (a.EndDate == null || a.EndDate >= day)).ToListAsync(ct);
        var apps = await Fsql.Select<AppsInfo>().Where(a => !a.IsDeleted).ToListAsync(a=>new {a.Id,a.AppsCode,a.NameLtId},ct);
        return ids.Select(id =>
        {
            var e = employees.Find(x => x.AuthUserId == id);
            var company = companies.Find(x => x.Id == e?.CompanyId);
            var position = positions.Find(x => x.EmpId == e?.Id);
            var dept = depts.Find(x => x.Id == position?.DeptId);
            return new UserLinks(id,e?.Id ?? 0,e?.EmpName,string.IsNullOrEmpty(company?.CnName) ? company?.EnName : company.CnName,
                dept?.NameLtId,apps.Where(a=>access.Any(g=>g.UserId==id && g.AppsId==a.Id)).Select(a=>(a.AppsCode,a.NameLtId)).ToList());
        }).ToList();
    }

    public async Task<object> Members(int appId, bool super, CancellationToken ct)
    {
        var users = await Fsql.Select<User>().Where(u => !u.IsDeleted && !u.IsAdmin)
            .OrderBy(u=>u.UserName).ToListAsync(u => new {u.Id,u.UserName,u.NickName,u.IsActived},ct);
        var grants = await Fsql.Select<AppsUser>().Where(a=>a.AppsId==appId && !a.IsDeleted).ToListAsync(ct);
        return users.Select(u =>
        {
            var row = grants.FirstOrDefault(x => x.UserId == u.Id);
            return new {u.Id,u.UserName,u.NickName,u.IsActived, Granted=row!=null, IsAdmin=row?.IsAdmin??false,
                BegDate=row?.BegDate, EndDate=row?.EndDate, Editable=super || (u.Id!=Current.UserId && row?.IsAdmin!=true)};
        }).ToList();
    }

    public Task SetMember(int appId, int uid, AppAccess? access)
        => WriteMembers(appId, [uid], access, false, default);

    public Task SetMembers(int appId, int[] userIds, AppAccess? access, CancellationToken ct)
        => WriteMembers(appId, userIds, access, true, ct);

    private async Task WriteMembers(int appId, int[] userIds, AppAccess? access, bool batch, CancellationToken ct)
    {
        if (userIds is not { Length: > 0 } || userIds.Any(id => id <= 0) ||
            userIds.Distinct().Count() != userIds.Length)
            throw new BusinessException("请选择有效且不重复的用户");
        using var unit = Fsql.CreateUnitOfWork();
        var tx = unit.GetOrBeginTransaction();
        await LanguageStore.LockAsync(tx, ct, useCurrentDatabase: true);
        var actor = await Fsql.Select<User>().WithTransaction(tx).Where(u=>u.Id==Current.UserId && u.IsActived && !u.IsDeleted).FirstAsync();
        var day = DateTime.Today;
        if (actor == null || (!actor.IsAdmin && !await Fsql.Select<AppsUser>().WithTransaction(tx)
            .AnyAsync(a=>a.AppsId==appId && a.UserId==actor.Id && !a.IsDeleted && a.IsAdmin
                && (a.BegDate==null || a.BegDate<=day) && (a.EndDate==null || a.EndDate>=day))))
            throw new BusinessException("无此应用管理权限", ApiCodes.Forbidden);
        if (!await Fsql.Select<AppsInfo>().WithTransaction(tx).AnyAsync(a=>a.Id==appId && !a.IsDeleted))
            throw new BusinessException("请选择有效应用和普通用户");
        var changes = new List<(object? Before,object After)>();
        foreach (var uid in userIds)
        {
            ct.ThrowIfCancellationRequested();
            if (!await Fsql.Select<User>().WithTransaction(tx).AnyAsync(u=>u.Id==uid && !u.IsAdmin && !u.IsDeleted))
                throw new BusinessException("请选择有效应用和普通用户");
            await AccountAccess.SetGrant(Fsql,tx,Current,uid,appId,access,actor.IsAdmin,changes,
                expectedGranted: batch ? access == null : null);
        }
        ct.ThrowIfCancellationRequested();
        unit.Commit();
        foreach (var change in changes) AuditChanges.Record(change.Before,change.After);
    }

    public async Task<object> Sessions(Guid current,CancellationToken ct)
    {
        var now = DateTime.UtcNow;
        var rows = await Fsql.Select<AccountSession>().Where(s=>!s.IsRevoked && s.ExpireTime>now)
            .OrderByDescending(s=>s.LastActiveTime).ToListAsync(ct);
        var users = await Fsql.Select<User>().Where(u=>!u.IsDeleted && u.IsActived)
            .ToListAsync(u=>new {u.Id,u.UserName,u.NickName},ct);
        return rows.Join(users,s=>s.UserId,u=>u.Id,(s,u)=>new { Id=s.Id.ToString(),u.UserName,u.NickName,
            Current=s.SessionId==current, LoginTime=Utc(s.LoginTime), LastActiveTime=Utc(s.LastActiveTime),ExpireTime=Utc(s.ExpireTime) }).ToList();
    }

    private static DateTime Utc(DateTime value) => DateTime.SpecifyKind(value,DateTimeKind.Utc);

    public async Task Disconnect(long id,Guid current)
    {
        var count = await Fsql.Update<AccountSession>().Where(s=>s.Id==id && !s.IsRevoked && s.SessionId!=current)
            .Set(s=>s.IsRevoked,true).Set(s=>s.RevokedTime,DateTime.UtcNow).ExecuteAffrowsAsync();
        if (count!=1) throw new BusinessException("会话已结束或为当前会话，请刷新列表");
    }
}
