using LinkWin.Dtos.Base.Auth;
using LinkWin.Serv.Base.Auth;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LinkWin.Api.Base.Controllers.Auth;

[ApiController, Authorize(Policy = "OrganizationAdmin"), Route("api/auth/organization")]
public class OrganizationController(IOrganizationService service) : ControllerBase
{
    [HttpGet]
    [HttpGet("departments")]
    [HttpGet("employees")]
    public Task<object> Directory(CancellationToken ct) => service.Directory(ct);

    [HttpPost("departments")]
    public Task<int> CreateDepartment(DepartmentCreateDto dto) => service.Department(0, dto, null);

    [HttpPut("departments/{id:int:min(1)}")]
    public Task<int> UpdateDepartment(int id, DepartmentCreateDto dto) => service.Department(id, dto, dto.Version);

    [HttpDelete("departments/{id:int:min(1)}")]
    public Task<int> DeleteDepartment(int id, [FromQuery] string version) => service.Department(id, null, version);

    [HttpPost("employees")]
    public Task<int> CreateEmployee(EmployeeCreateDto dto) => service.Employee(0, dto, null);

    [HttpPut("employees/{id:int:min(1)}")]
    public Task<int> UpdateEmployee(int id, EmployeeCreateDto dto) => service.Employee(id, dto, dto.Version);

    [HttpDelete("employees/{id:int:min(1)}")]
    public Task<int> DeleteEmployee(int id, [FromQuery] string version) => service.Employee(id, null, version);
}
