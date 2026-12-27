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
