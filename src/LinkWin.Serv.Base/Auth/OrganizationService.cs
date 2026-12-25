using LinkWin.Core.Dtos;
using LinkWin.Core.Localization;
using LinkWin.Dtos.Base.Auth;
using LinkWin.Ent.Base.Auth;
using LinkWin.Entity;
using LinkWin.Repo.Base.Auth;
using LinkWin.Repository;
using LinkWin.Repository.Localization;
using LinkWin.Service.Localization;
using Mapster;
using static LinkWin.Serv.Base.Auth.OrganizationRules;

namespace LinkWin.Serv.Base.Auth;

public interface IOrganizationService : LinkWin.Service.IService
{
    Task<object> Directory(CancellationToken ct);
    Task<int> Department(int id, DepartmentCreateDto? input, string? version);
    Task<int> Employee(int id, EmployeeCreateDto? input, string? version);
}

public sealed class OrganizationService(IOrganizationRepository repo, ILangTextService texts) : IOrganizationService
{
    private static string Version(AuditEntity<int> row) => (row.UpdateTime ?? row.CreateTime).Ticks.ToString();
    private static void Check(bool invalid, string message)
    {
        if (invalid) throw new BusinessException(message);
    }

    private static T Existing<T>(List<T> rows, int id, string? version) where T : AuditEntity<int>, new()
    {
        if (id == 0) return new();
        var row = rows.SingleOrDefault(x => x.Id == id) ?? throw new BusinessException("记录不存在或已被删除");
        Check(Version(row) != version, "记录已更新，请刷新后重试");
        return row;
    }

    private static bool Working(Employee e, DateTime today) =>
        e.EmpStatus == 1 && Includes(e.EntryDate, e.LeaveDate, today);

    public async Task<object> Directory(CancellationToken ct)
    {
        var rows = await repo.Load(null, ct);
        var names = await texts.GetListAsync(rows.Departments.Select(x => x.NameLtId), ct);
        var today = DateTime.Today;
        var links = rows.Assignments.ToLookup(x => x.EmpId);
        var enabled = rows.Departments.Where(d => d.IsActived).Select(d => d.Id).ToHashSet();
        return new
        {
            rows.Companies, rows.Users,
            Departments = rows.Departments.Select(d => new
            {
                d.Id, d.ParentId, d.DeptCode, d.DirectorId, d.DeptType, d.SortIndex, d.IsActived,
                d.Remark, Version = Version(d), Names = names.GetValueOrDefault(d.NameLtId)?.Values ?? new Dictionary<string,string>(),
                DisplayName = names.GetValueOrDefault(d.NameLtId)?.DisplayName ?? d.DeptCode
            }),
            Employees = rows.Employees.Select(e => new
            {
                e.Id, e.EmpCode, e.EmpName, e.NameEn, e.AuthUserId, e.CompanyId, e.Phone, e.Email, e.EntryDate, e.LeaveDate,
                e.EmpStatus, e.Remark, Version = Version(e),
                Assignments = links[e.Id].Select(a => new
                {
                    a.Id, a.DeptId, a.EmpType, a.IsPrimary, a.SortIndex, a.BegDate, a.EndDate, a.IsActived, a.Remark,
                    Effective = Working(e, today) && enabled.Contains(a.DeptId) && a.IsActived && Includes(a.BegDate, a.EndDate, today)
                })
            })
        };
    }

    // 与名称维护共用同一事务锁，避免并发绑定同一账号或写入重叠任职。
    private async Task<int> Commit(Func<OrgRows, ILanguageWriteSession, Task<int>> work)
    {
        changes.Clear();
        var key = await texts.InTransactionAsync(async session =>
            await work(await repo.Load(session.Transaction, CancellationToken.None), session));
        foreach (var (before, after) in changes) AuditChanges.Record(before, after);
        return key;
    }

    private readonly List<(object? Before, object After)> changes = new();

    private async Task Save<T>(T row, object? before, ILanguageWriteSession session) where T : AuditEntity<int>
    {
        await repo.Write(row, session.Transaction);
        changes.Add((before, row));
    }

    public async Task<int> Department(int id, DepartmentCreateDto? input, string? version)
    {
        var name = input == null ? null : await DataNameChange.PrepareAsync(texts, input.Names);
        return await Commit(async (rows, session) =>
        {
            var row = Existing(rows.Departments, id, version);
            var before = id == 0 ? null : AuditChanges.Copy(row);
            var area = await DataNameStore.Public.RequireAreaAsync(session.Transaction, "Auth.Department",
                id == 0 ? null : row.NameLtId);
            Check(id > 0 && rows.Departments.Any(d => d.Id != id && d.NameLtId == row.NameLtId),
                "多个部门关联了同一名称，请先修复名称关联");
            if (input == null)
            {
                Check(rows.Departments.Any(d => d.ParentId == id) || rows.Assignments.Any(a => a.DeptId == id),
                    "部门有下级或任职记录，请先处理关联，或停用部门");
                await session.DeleteAsync(row.NameLtId);
                row.IsDeleted = true;
            }
            else
            {
                CheckParent(rows.Departments, id, input.ParentId);
                input.DeptCode = input.DeptCode.Trim();
                Check(rows.Departments.Any(d => d.Id != id && string.Equals(d.DeptCode, input.DeptCode, StringComparison.OrdinalIgnoreCase)), "部门编码已存在");
                var today = DateTime.Today;
                Check(input.DirectorId != 0 && !(rows.Employees.Any(e => e.Id == input.DirectorId && Working(e, today)) &&
                    rows.Assignments.Any(a => a.DeptId == id && a.EmpId == input.DirectorId && a.IsActived && Includes(a.BegDate,a.EndDate,today))),
                    "负责人必须是该部门当前的在职员工");
                input.Adapt(row);
                if (id == 0)
                {
                    row.NameLtId = await name!.ReserveAsync(session, area, row.DeptCode);
                    await repo.Write(row, session.Transaction);
                }
                await name!.SaveAsync(session, area, row.Id, row.NameLtId, row.DeptCode, row.SortIndex);
            }
            await Save(row, before, session);
            return row.Id;
        });
    }

    public Task<int> Employee(int id, EmployeeCreateDto? input, string? version) => Commit(async (rows, session) =>
    {
        var employee = Existing(rows.Employees, id, version);
        var before = id == 0 ? null : AuditChanges.Copy(employee);
        var old = rows.Assignments.Where(x => x.EmpId == id).ToDictionary(x => x.Id);
        var items = input?.Assignments ?? [];
        if (input == null)
        {
            Check(old.Count != 0, "该员工有任职记录，请保留历史并设置为离职");
            employee.IsDeleted = true;
        }
        else
        {
            Check(input.Assignments == null, "请提交任职信息");
            input.EmpCode = input.EmpCode.Trim();
            Check(input.CompanyId != 0 && !rows.Companies.Any(c => c.Value == input.CompanyId), "公司不存在或已删除");
            Check(rows.Employees.Any(x => x.Id != id && string.Equals(x.EmpCode, input.EmpCode, StringComparison.OrdinalIgnoreCase)), "员工编号已存在");
            Check(input.AuthUserId != 0 && !rows.Users.Any(x => x.Value == input.AuthUserId), "关联账号不存在");
            Check(input.AuthUserId != 0 && rows.Employees.Any(x => x.Id != id && x.AuthUserId == input.AuthUserId), "此账号已关联其他员工");
            if (input.DisableAccount)
            {
                Check(input.EmpStatus != 3 || id == 0 || employee.AuthUserId == 0 || employee.AuthUserId != input.AuthUserId,
                    "仅可在离职时停用原关联账号");
                var account = await repo.Account(employee.AuthUserId,session.Transaction);
                var previous = AuditChanges.Copy(account);
                account.IsActived = false;
                await Save(account,previous,session);
            }
            input.Adapt(employee);
            employee.EntryDate = employee.EntryDate?.Date;
            employee.LeaveDate = employee.LeaveDate?.Date;
            Check(employee.LeaveDate < employee.EntryDate, "离职日期不能早于入职日期");
            CheckAssignments(items, rows.Departments);
            var inactive = rows.Departments.Where(x => !x.IsActived).Select(x => x.Id).ToHashSet();
            Check(items.Any(a => inactive.Contains(a.DeptId) && a.IsActived &&
                (!old.TryGetValue(a.Id, out var prior) || !prior.IsActived)), "停用部门不能新增或启用任职");
        }
        var today = DateTime.Today;
        Check(id > 0 && rows.Departments.Any(d => d.DirectorId == id &&
            (employee.IsDeleted || !Working(employee, today) || !items.Any(a => a.DeptId == d.Id && a.IsActived && Includes(a.BegDate, a.EndDate, today)))),
            "请先变更该员工负责部门的负责人");
        await Save(employee, before, session);
        foreach (var item in items)
        {
            var link = new DeptEmpl();
            if (item.Id != 0)
            {
                if (!old.Remove(item.Id, out var existing) || existing.DeptId != item.DeptId)
                    throw new BusinessException("任职记录已变更，调岗请结束原任职并新增任职");
                link = existing;
            }
            var original = item.Id == 0 ? null : AuditChanges.Copy(link);
            item.Adapt(link);
            link.EmpId = employee.Id;
            await Save(link, original, session);
        }
        foreach (var link in old.Values)
        {
            var original = AuditChanges.Copy(link);
            link.IsDeleted = true;
            await Save(link, original, session);
        }
        return employee.Id;
    });
}
