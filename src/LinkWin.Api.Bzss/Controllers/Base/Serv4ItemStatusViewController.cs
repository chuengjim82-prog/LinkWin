using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Serv.Bzss.Base;

namespace LinkWin.Api.Bzss.Controllers.Base;

[ApiController]
[Route("api/base/serv4-item-status-view")]
[Authorize]
public partial class Serv4ItemStatusViewController : ControllerBase
{
    private readonly IServ4ItemStatusViewService _svc;
    public Serv4ItemStatusViewController(IServ4ItemStatusViewService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<Serv4ItemStatusViewDto>> Page([FromQuery] Serv4ItemStatusQueryDto q) => _svc.PageAsync(q, HttpContext.RequestAborted);

    [HttpGet("{id:int}")]
    public Task<Serv4ItemStatusViewDto?> Get(int id) => _svc.GetAsync(id, HttpContext.RequestAborted);
}
