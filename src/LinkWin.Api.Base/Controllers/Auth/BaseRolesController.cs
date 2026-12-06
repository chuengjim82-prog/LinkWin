using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Api.Base.Filters;
using LinkWin.Serv.Base.Abstractions;
using LinkWin.Dtos.Base;
using LinkWin.Dtos.Base.Auth;
using LinkWin.Serv.Base.Auth;

namespace LinkWin.Api.Base.Controllers.Auth;

[ApiController]
[Route("api/auth/base-roles")]
[Authorize]
public partial class BaseRolesController : ControllerBase
{
    private readonly IBaseRoleService _svc;
    public BaseRolesController(IBaseRoleService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<BaseRoleDto>> Page([FromQuery] BaseRoleQueryDto q) => _svc.PageAsync(q);

    [HttpGet("{id:long}")]
    public Task<BaseRoleDto?> Get(long id) => _svc.GetAsync(id);

    [HttpPost]
    public Task<long> Create([FromBody] BaseRoleCreateDto dto) => _svc.CreateAsync(dto);

    [HttpPut("{id:long}")]
    public Task Update(long id, [FromBody] BaseRoleUpdateDto dto) => _svc.UpdateAsync(id, dto);

    [HttpDelete("{id:long}")]
    public Task Delete(long id) => _svc.DeleteAsync(id);
}
