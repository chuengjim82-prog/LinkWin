using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;
using LinkWin.Serv.Base.Auth;

namespace LinkWin.Api.Base.Controllers.Auth;

[ApiController]
[Route("api/auth/apps-menus")]
[Route("api/auth/crud-menus")] // 兼容旧版管理端。
[Authorize]
public partial class AppsMenusController : ControllerBase
{
    private readonly IAppsMenuService _svc;
    public AppsMenusController(IAppsMenuService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<AppsMenuDto>> Page([FromQuery] AppsMenuQueryDto q) => _svc.PageAsync(q, HttpContext.RequestAborted);

    [HttpGet("{id:int}")]
    public Task<AppsMenuDto?> Get(int id) => _svc.GetAsync(id, HttpContext.RequestAborted);

    [HttpPost]
    public Task<int> Create([FromBody] AppsMenuCreateDto dto) => _svc.CreateAsync(dto);

    [HttpPut("{id:int}")]
    public Task Update(int id, [FromBody] AppsMenuUpdateDto dto) => _svc.UpdateAsync(id, dto);

    [HttpDelete("{id:int}")]
    public Task Delete(int id) => _svc.DeleteAsync(id);
}
