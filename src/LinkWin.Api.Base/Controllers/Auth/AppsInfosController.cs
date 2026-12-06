using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Api.Base.Filters;
using LinkWin.Serv.Base.Abstractions;
using LinkWin.Dtos.Base;
using LinkWin.Dtos.Base.Auth;
using LinkWin.Serv.Base.Auth;

namespace LinkWin.Api.Base.Controllers.Auth;

[ApiController]
[Route("api/auth/apps-infos")]
[Authorize]
public partial class AppsInfosController : ControllerBase
{
    private readonly IAppsInfoService _svc;
    public AppsInfosController(IAppsInfoService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<AppsInfoDto>> Page([FromQuery] AppsInfoQueryDto q) => _svc.PageAsync(q);

    [HttpGet("{id:long}")]
    public Task<AppsInfoDto?> Get(long id) => _svc.GetAsync(id);

    [HttpPost]
    public Task<long> Create([FromBody] AppsInfoCreateDto dto) => _svc.CreateAsync(dto);

    [HttpPut("{id:long}")]
    public Task Update(long id, [FromBody] AppsInfoUpdateDto dto) => _svc.UpdateAsync(id, dto);

    [HttpDelete("{id:long}")]
    public Task Delete(long id) => _svc.DeleteAsync(id);
}
