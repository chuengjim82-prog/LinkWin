using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Api.Base.Filters;
using LinkWin.Serv.Base.Abstractions;
using LinkWin.Dtos.Base;
using LinkWin.Dtos.Base.Auth;
using LinkWin.Serv.Base.Auth;

namespace LinkWin.Api.Base.Controllers.Auth;

[ApiController]
[Route("api/auth/apps-users")]
[Authorize]
public partial class AppsUsersController : ControllerBase
{
    private readonly IAppsUserService _svc;
    public AppsUsersController(IAppsUserService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<AppsUserDto>> Page([FromQuery] AppsUserQueryDto q) => _svc.PageAsync(q);

    [HttpGet("{id:long}")]
    public Task<AppsUserDto?> Get(long id) => _svc.GetAsync(id);

    [HttpPost]
    public Task<long> Create([FromBody] AppsUserCreateDto dto) => _svc.CreateAsync(dto);

    [HttpPut("{id:long}")]
    public Task Update(long id, [FromBody] AppsUserUpdateDto dto) => _svc.UpdateAsync(id, dto);

    [HttpDelete("{id:long}")]
    public Task Delete(long id) => _svc.DeleteAsync(id);
}
