using System.Data.Common;
using FreeSql;
using LinkWin.Core;
using LinkWin.Core.Dtos;
using LinkWin.Core.Entities;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;
using LinkWin.Repository.Localization;

namespace LinkWin.Repo.Base.Auth;

internal static class FunctionWrites
{
    public static async Task<int> Save<T>(IFreeSql db, ICurrentUser actor, T input, bool delete = false)
        where T : class, IAuditEntity<int>, new()
    {
        using var unit = db.CreateUnitOfWork();
        var tx = unit.GetOrBeginTransaction();
        await LanguageStore.LockAsync(tx, default, useCurrentDatabase: true);
        var changes = new List<(object? Before, object After)>();
        var result = await Apply(db, actor, tx, input, delete, changes);
        unit.Commit();
        foreach (var (before, after) in changes) AuditChanges.Record(before, after);
        return result;
    }

    internal static async Task<int> Apply<T>(IFreeSql db, ICurrentUser actor, DbTransaction tx, T input,
        bool delete, List<(object? Before, object After)> changes, bool syncAdmin = false)
        where T : class, IAuditEntity<int>, new()
    {
        var id = input.Id;
        var old = id == 0 ? null : await db.Select<T>().WithTransaction(tx)
            .Where(x => x.Id == id && !x.IsDeleted).ForUpdate().FirstAsync();
        if ((delete || id != 0) && old == null) throw new BusinessException(MessageKeys.RecordNotFound, ApiCodes.NotFound);
        if (!syncAdmin && input is CrudRoleUser target)
        {
            var previous = (old as CrudRoleUser)?.CrudRoleId ?? 0;
            if (await db.Select<CrudRole>().WithTransaction(tx).AnyAsync(r =>
                (r.Id == previous || r.Id == target.CrudRoleId) && r.RoleCode == CrudRole.AppAdminCode))
                throw new BusinessException("系统管理员成员请在应用授权中维护", ApiCodes.Forbidden);
        }
        var now = DateTime.UtcNow;
        if (delete)
        {
            if (input is CrudItem && await db.Select<CrudItem>().WithTransaction(tx).AnyAsync(x => !x.IsDeleted && x.ParentId == id))
                throw new BusinessException("请先移除下级接口");
            input = (T)AuditChanges.Copy(old)!;
            input.IsDeleted = true;
            input.DeleterId = actor.UserId;
            input.DeleterNic = actor.UserNic;
            input.DeleteTime = now;
        }
        else
        {
            switch (input)
            {
                case CrudRoleCrud link:
                    var app = await Role(db, tx, link.CrudRoleId);
                    if (!await db.Select<CrudInfo>().WithTransaction(tx)
                        .AnyAsync(x => x.Id == link.CrudInfoId && !x.IsDeleted && x.AppsId == app))
                        throw new BusinessException("功能与角色必须属于同一应用");
                    if (await db.Select<CrudRoleCrud>().WithTransaction(tx).AnyAsync(x => x.Id != id && !x.IsDeleted
                        && x.CrudRoleId == link.CrudRoleId && x.CrudInfoId == link.CrudInfoId))
                        throw new BusinessException("此角色已有该功能");
                    break;
                case CrudRoleUser member:
                    await Role(db, tx, member.CrudRoleId);
                    member.BegDate = member.BegDate?.Date;
                    member.EndDate = member.EndDate?.Date;
                    if (member.EndDate < member.BegDate) throw new BusinessException("结束日期不能早于开始日期");
                    if (!await db.Select<User>().WithTransaction(tx).AnyAsync(x => x.Id == member.AuthUserId && !x.IsDeleted))
                        throw new BusinessException("用户不存在");
                    if (await db.Select<CrudRoleUser>().WithTransaction(tx).AnyAsync(x => x.Id != id && !x.IsDeleted
                        && x.CrudRoleId == member.CrudRoleId && x.AuthUserId == member.AuthUserId))
                        throw new BusinessException("该用户已有此角色，请编辑有效期");
                    break;
                case CrudItem item:
                    await CheckItem(db, tx, item);
                    break;
            }
            if (input is IUpdateAudit audit && old != null)
            {
                audit.UpdateTime = now;
                audit.UpdaterId = actor.UserId;
                audit.UpdaterNic = actor.UserNic;
            }
        }
        if (old == null)
        {
            input.CreatorId = actor.UserId;
            input.CreatorNic = actor.UserNic;
            input.CreateTime = now;
            input.Id = checked((int)await db.Insert(input).WithTransaction(tx).ExecuteIdentityAsync());
        }
        else
        {
            input.CreatorId = old.CreatorId;
            input.CreatorNic = old.CreatorNic;
            input.CreateTime = old.CreateTime;
            if (await db.Update<T>().WithTransaction(tx).SetSource(input).ExecuteAffrowsAsync() != 1)
                throw new BusinessException("保存失败，请刷新后重试");
        }
        changes.Add((old, input));
        return id == 0 ? input.Id : 1;
    }

    private static async Task<int> Role(IFreeSql db, DbTransaction tx, int id)
    {
        var role = await db.Select<CrudRole>().WithTransaction(tx).Where(r => !r.IsDeleted && r.Id == id).FirstAsync()
            ?? throw new BusinessException("角色不存在");
        return role.AppsId;
    }

    private static async Task CheckItem(IFreeSql db, DbTransaction tx, CrudItem row)
    {
        row.Method = row.Method.Trim().ToUpperInvariant();
        row.Action = row.Action.Trim().ToLowerInvariant();
        row.ApiPath = FunctionRoute.Normalize(row.ApiPath);
        if (row.Method is not ("GET" or "POST" or "PUT" or "PATCH" or "DELETE" or "HEAD" or "OPTIONS")
            || row.Action.Length == 0 || !row.ApiPath.StartsWith("/api/", StringComparison.Ordinal)
            || row.ApiPath.Contains('?') || row.ApiPath.Contains("//") || row.ApiPath.Contains('*')
            || row.ApiPath.Replace("{id}", "").IndexOfAny(['{','}','#',' ']) >= 0)
            throw new BusinessException("请填写请求方法、业务动作和接口模板，例如 /api/basc/company/{id}");
        var funcs = await db.Select<CrudInfo>().WithTransaction(tx).Where(x => !x.IsDeleted).ToListAsync();
        var app = funcs.Find(x => x.Id == row.CrudInfoId)?.AppsId ?? throw new BusinessException("功能不存在");
        var ids = funcs.Where(f => f.AppsId == app).Select(f => f.Id).ToArray();
        var rows = await db.Select<CrudItem>().WithTransaction(tx).Where(x => !x.IsDeleted && ids.Contains(x.CrudInfoId)).ToListAsync();
        if (row.Id != 0 && rows.All(x => x.Id != row.Id)) throw new BusinessException("不能跨应用移动接口");
        if (rows.Any(x => x.Id != row.Id && x.Method.Equals(row.Method, StringComparison.OrdinalIgnoreCase)
            && FunctionRoute.Normalize(x.ApiPath) == row.ApiPath)) throw new BusinessException("本应用已配置该请求方法和路径");
        var seen = new HashSet<int> { row.Id };
        for (var parent = row.ParentId; parent != 0;)
        {
            if (!seen.Add(parent)) throw new BusinessException("接口层级不能循环");
            parent = rows.Find(x => x.Id == parent)?.ParentId ?? throw new BusinessException("上级接口必须属于同一应用");
        }
    }
}
