using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Serv.Bzss.Base;

namespace LinkWin.Api.Bzss.Controllers.Base;

[ApiController]
[Route("api/base/serv4-item-cost-view")]
[Authorize]
public partial class Serv4ItemCostViewController : ControllerBase
{
    private readonly IServ4ItemCostViewService _svc;
    public Serv4ItemCostViewController(IServ4ItemCostViewService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<Serv4ItemCostViewDto>> Page([FromQuery] Serv4ItemCostQueryDto q) => _svc.PageAsync(q, HttpContext.RequestAborted);

    [HttpGet("{id:long}")]
    public Task<Serv4ItemCostViewDto?> Get(long id) => _svc.GetAsync(id, HttpContext.RequestAborted);
}
