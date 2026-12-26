using System.Data.Common;
using FreeSql;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Base.Auth;
using LinkWin.Ent.Base.Basc;
using LinkWin.Entity;
using LinkWin.Repository;
using Microsoft.Extensions.DependencyInjection;

namespace LinkWin.Repo.Base.Auth;

public record OrgOption(int Value, string Label);
public record OrgRows(List<Department> Departments, List<Employee> Employees, List<DeptEmpl> Assignments,
    List<OrgOption> Companies, List<OrgOption> Users);

public interface IOrganizationRepository : LinkWin.Repository.IRepository
{
    Task<User> Account(int id, DbTransaction tx);
    Task<OrgRows> Load(DbTransaction? tx, CancellationToken ct);
    Task Write<T>(T row, DbTransaction tx) where T : AuditEntity<int>;
}

public sealed class OrganizationRepository([FromKeyedServices(DbKeys.Base)] IFreeSql db, ICurrentUser user)
    : IOrganizationRepository
{
    public async Task<User> Account(int id, DbTransaction tx)
    {
        var account = await db.Select<User>().WithTransaction(tx).Where(u=>u.Id==id && !u.IsDeleted).ForUpdate().FirstAsync()
            ?? throw new BusinessException("员工账号不存在");
        if (!await db.Select<User>().WithTransaction(tx)
            .AnyAsync(u => u.Id == user.UserId && u.IsAdmin && u.IsActived && !u.IsDeleted)
            && (id == user.UserId || account.IsAdmin || await db.Select<AppsUser>().WithTransaction(tx)
                .AnyAsync(a => a.UserId == id && !a.IsDeleted && a.IsAdmin)))
            throw new BusinessException("无权停用本人或管理员", ApiCodes.Forbidden);
        if (account.IsAdmin && account.IsActived) await AccountAccess.ProtectAdmin(db,tx,id);
        await AccountAccess.Revoke(db,tx,id);
        return account;
    }

    public async Task<OrgRows> Load(DbTransaction? tx, CancellationToken ct)
    {
        var departments = await db.Select<Department>().WithTransaction(tx).Where(x => !x.IsDeleted)
            .OrderBy(x => x.SortIndex).OrderBy(x => x.Id).ToListAsync(ct);
        var employees = await db.Select<Employee>().WithTransaction(tx).Where(x => !x.IsDeleted)
            .OrderBy(x => x.EmpCode).ToListAsync(ct);
        var assignments = await db.Select<DeptEmpl>().WithTransaction(tx).Where(x => !x.IsDeleted)
            .OrderBy(x => x.SortIndex).OrderBy(x => x.Id).ToListAsync(ct);
        var companies = await db.Select<Company>().WithTransaction(tx).Where(x => !x.IsDeleted)
            .ToListAsync(x => new { x.Id, x.NameLc, x.NameEn }, ct);
        var accounts = await db.Select<User>().WithTransaction(tx).Where(x => !x.IsDeleted)
            .ToListAsync(x => new { x.Id, x.UserName, x.NickName }, ct);
        return new(departments, employees, assignments,
            companies.Select(x => new OrgOption(x.Id, string.IsNullOrWhiteSpace(x.NameLc) ? x.NameEn : x.NameLc)).ToList(),
            accounts.Select(x => new OrgOption(x.Id, $"{x.UserName} · {x.NickName}")).ToList());
    }

    public async Task Write<T>(T row, DbTransaction tx) where T : AuditEntity<int>
    {
        if (row.Id == 0)
        {
            row.CreatorId = user.UserId;
            row.CreatorNic = user.UserNic;
            row.CreateTime = DateTime.UtcNow;
            row.Id = checked((int)await db.Insert(row).WithTransaction(tx).ExecuteIdentityAsync());
            return;
        }
        if (row.IsDeleted)
        {
            row.DeleterId = user.UserId;
            row.DeleterNic = user.UserNic;
            row.DeleteTime = DateTime.UtcNow;
        }
        else
        {
            row.UpdaterId = user.UserId;
            row.UpdaterNic = user.UserNic;
            row.UpdateTime = DateTime.UtcNow;
        }
        if (await db.Update<T>().WithTransaction(tx).SetSource(row).Where(x => !x.IsDeleted).ExecuteAffrowsAsync() != 1)
            throw new BusinessException("记录已变更，请刷新后重试");
    }
}
