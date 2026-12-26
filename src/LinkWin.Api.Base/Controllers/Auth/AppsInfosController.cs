using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;
using LinkWin.Serv.Base.Auth;

namespace LinkWin.Api.Base.Controllers.Auth;

[ApiController]
[Route("api/auth/apps-infos")]
[Authorize(Policy = "AccountAdmin")]
public partial class AppsInfosController : ControllerBase
{
    private readonly IAppsInfoService _svc;
    public AppsInfosController(IAppsInfoService svc) => _svc = svc;

    [HttpGet]
    public async Task<PagedResult<AppsInfoDto>> Page([FromQuery] AppsInfoQueryDto q)
    {
        var page = await _svc.PageAsync(q, HttpContext.RequestAborted);
        if (!IsSuperAdmin) foreach (var item in page.Items) item.AppSecret = "";
        return page;
    }

    [HttpGet("{id:int}")]
    public async Task<AppsInfoDto?> Get(int id)
    {
        var item = await _svc.GetAsync(id, HttpContext.RequestAborted);
        if (item != null && !IsSuperAdmin) item.AppSecret = "";
        return item;
    }

    private bool IsSuperAdmin => HttpContext.Items["grants"] is List<Infrastructure.AppGrant> grants &&
        grants.Any(g => g.AppsCode == "BASE" && g.IsAdmin);

    [HttpPost]
    public Task<int> Create([FromBody] AppsInfoCreateDto dto) => _svc.CreateAsync(dto);

    [HttpPut("{id:int}")]
    public Task Update(int id, [FromBody] AppsInfoUpdateDto dto) => _svc.UpdateAsync(id, dto);

    [HttpDelete("{id:int}")]
    public Task Delete(int id) => _svc.DeleteAsync(id);
}
