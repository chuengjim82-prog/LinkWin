using System.Data.Common;
using FreeSql;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Base.Auth;
using LinkWin.Ent.Base.Basc;
using LinkWin.Entity;
using LinkWin.Repository;
using Microsoft.Extensions.DependencyInjection;

namespace LinkWin.Repo.Base.Auth;

public record OrgRows(List<Department> Departments, List<Employee> Employees, List<DeptEmpl> Assignments,
    List<OrgOption> Companies, List<OrgOption> Users);
