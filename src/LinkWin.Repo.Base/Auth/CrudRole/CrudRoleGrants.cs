using FreeSql;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;
using LinkWin.Repository.Localization;
using System.Data.Common;
using System.Security.Cryptography;
using System.Text.Json;

namespace LinkWin.Repo.Base.Auth;

public record GrantUser(int Id, string Label, bool Enabled);
public record CrudGrantRows(CrudRole Role, List<CrudInfo> Features, List<AppsMenu> Menus,
    List<CrudRoleCrud> Links, List<CrudRoleUser> Members, List<GrantUser> Users)
{
    public string? ReadOnlyReason { get; init; }
    public HashSet<int>? Assignable { get; init; }
    public string Version => Convert.ToHexString(SHA256.HashData(JsonSerializer.SerializeToUtf8Bytes(new
    {
        Role.Id, Role.AppsId, Role.RoleCode, Role.IsActived,
        Links = Links.OrderBy(x => x.Id).Select(x => new { x.Id, x.CrudInfoId }),
        Members = Members.OrderBy(x => x.Id).Select(x => new { x.Id, x.AuthUserId, x.BegDate, x.EndDate }),
        Features = Features.OrderBy(x => x.Id).Select(x => new { x.Id, x.ParentId, x.CrudCode, x.DataInfoId }),
        Menus = Menus.OrderBy(x => x.Id).Select(x => new { x.Id, x.ParentId, x.CrudInfoId, x.AllowAny })
    })));
}

public record MemberChange(int UserId, DateTime? BegDate, DateTime? EndDate);
public record CrudGrantChange(string Version, int[] Add, int[] Remove, MemberChange[] Members, int[] RemoveUsers);

public partial interface ICrudRoleRepository
{
    Task<CrudGrantRows> ReadGrants(int roleId, CancellationToken ct);
    Task<int> SaveGrants(int roleId, CrudGrantChange change, CancellationToken ct);
}

public partial class CrudRoleRepository
{
    public async Task<CrudGrantRows> ReadGrants(int roleId, CancellationToken ct)
    {
        var rows = await LoadGrants(roleId, null, ct);
        try
        {
            var ids = await RoleBoundary.Function(Fsql, null, Current.UserId, rows.Role, "grant");
            return ids == null ? rows : rows with
            {
                Assignable = ids, Users = rows.Users.Where(u => u.Id != Current.UserId).ToList()
            };
        }
        catch (BusinessException ex) when (ex.Code == ApiCodes.Forbidden)
        {
            return rows with { ReadOnlyReason = ex.Message };
        }
    }

    private async Task<CrudGrantRows> LoadGrants(int roleId, DbTransaction? tx, CancellationToken ct)
    {
        var role = await Fsql.Select<CrudRole>().WithTransaction(tx).Where(r => r.Id == roleId && !r.IsDeleted)
            .FirstAsync(ct) ?? throw new BusinessException("角色不存在", ApiCodes.NotFound);
        var features = await Fsql.Select<CrudInfo>().WithTransaction(tx)
            .Where(f => !f.IsDeleted && f.AppsId == role.AppsId).OrderBy(f => f.SortIndex).OrderBy(f => f.Id).ToListAsync(ct);
        var menus = await Fsql.Select<AppsMenu>().WithTransaction(tx)
            .Where(m => !m.IsDeleted && m.AppsId == role.AppsId).OrderBy(m => m.SortIndex).OrderBy(m => m.Id).ToListAsync(ct);
        var links = await Fsql.Select<CrudRoleCrud>().WithTransaction(tx)
            .Where(x => !x.IsDeleted && x.CrudRoleId == roleId).ToListAsync(ct);
        var members = await Fsql.Select<CrudRoleUser>().WithTransaction(tx)
            .Where(x => !x.IsDeleted && x.CrudRoleId == roleId).ToListAsync(ct);
        var accounts = await Fsql.Select<User>().WithTransaction(tx).Where(u => !u.IsDeleted)
            .OrderBy(u => u.UserName).ToListAsync(u => new { u.Id, u.UserName, u.NickName, u.IsActived }, ct);
        return new(role, features, menus, links, members,
            accounts.Select(u => new GrantUser(u.Id, $"{u.UserName} · {u.NickName}", u.IsActived)).ToList());
    }

    public async Task<int> SaveGrants(int roleId, CrudGrantChange change, CancellationToken ct)
    {
        using var unit = Fsql.CreateUnitOfWork();
        var tx = unit.GetOrBeginTransaction();
        await LanguageStore.LockAsync(tx, ct, useCurrentDatabase: true);
        var rows = await LoadGrants(roleId, tx, ct);
        await RoleBoundary.Function(Fsql, tx, Current.UserId, rows.Role, "grant", change);
        if (rows.Version != change.Version)
            throw new BusinessException("角色授权已变更，请重新加载后再保存", ApiCodes.Conflict);
        var links = rows.Links.ToLookup(x => x.CrudInfoId);
        var members = rows.Members.ToLookup(x => x.AuthUserId);
        var allowed = rows.Features.Select(f => f.Id).ToHashSet();
        var enabled = rows.Users.Where(u => u.Enabled).Select(u => u.Id).ToHashSet();
        if (change.Add.Any(id => !allowed.Contains(id) || links.Contains(id)) ||
            change.Remove.Any(id => !links.Contains(id)) ||
            change.RemoveUsers.Any(id => !members.Contains(id)) ||
            change.Members.Any(m => !enabled.Contains(m.UserId) || members[m.UserId].Count() > 1))
            throw new BusinessException("请检查所属应用、重复授权和成员状态");

        var changes = new List<(object? Before, object After)>();
        foreach (var id in change.Remove)
            foreach (var link in links[id])
                await FunctionWrites.Apply(Fsql, Current, tx, link, true, changes);
        foreach (var id in change.Add)
            await FunctionWrites.Apply(Fsql, Current, tx,
                new CrudRoleCrud { CrudRoleId = roleId, CrudInfoId = id }, false, changes);
        foreach (var id in change.RemoveUsers)
            foreach (var member in members[id])
                await FunctionWrites.Apply(Fsql, Current, tx, member, true, changes);
        foreach (var m in change.Members)
        {
            var member = new CrudRoleUser
            {
                Id = members[m.UserId].SingleOrDefault()?.Id ?? 0, CrudRoleId = roleId,
                AuthUserId = m.UserId, BegDate = m.BegDate, EndDate = m.EndDate
            };
            await FunctionWrites.Apply(Fsql, Current, tx, member, false, changes);
        }
        ct.ThrowIfCancellationRequested();
        unit.Commit();
        foreach (var (before, after) in changes) AuditChanges.Record(before, after);
        return changes.Count;
    }
}
