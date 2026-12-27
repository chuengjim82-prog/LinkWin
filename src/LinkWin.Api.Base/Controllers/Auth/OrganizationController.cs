using LinkWin.Dtos.Base.Auth;
using LinkWin.Serv.Base.Auth;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LinkWin.Api.Base.Controllers.Auth;

[ApiController, Authorize(Policy = "OrganizationAdmin"), Route("api/auth")]
public class OrganizationController(IOrganizationService service) : ControllerBase
{
    [HttpGet("organization")]
    [HttpGet("department")]
    [HttpGet("employee")]
    public Task<object> Directory(CancellationToken ct) => service.Directory(ct);

    [HttpPost("department")]
    public Task<int> CreateDepartment(DepartmentCreateDto dto) => service.Department(0, dto, null);

    [HttpPut("department/{id:int:min(1)}")]
    public Task<int> UpdateDepartment(int id, DepartmentCreateDto dto) => service.Department(id, dto, dto.Version);

    [HttpDelete("department/{id:int:min(1)}")]
    public Task<int> DeleteDepartment(int id, [FromQuery] string version) => service.Department(id, null, version);

    [HttpPost("employee")]
    public Task<int> CreateEmployee(EmployeeCreateDto dto) => service.Employee(0, dto, null);

    [HttpPut("employee/{id:int:min(1)}")]
    public Task<int> UpdateEmployee(int id, EmployeeCreateDto dto) => service.Employee(id, dto, dto.Version);

    [HttpDelete("employee/{id:int:min(1)}")]
    public Task<int> DeleteEmployee(int id, [FromQuery] string version) => service.Employee(id, null, version);
}
