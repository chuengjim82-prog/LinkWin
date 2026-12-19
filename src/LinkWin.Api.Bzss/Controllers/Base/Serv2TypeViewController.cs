using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Serv.Bzss.Base;

namespace LinkWin.Api.Bzss.Controllers.Base;

[ApiController]
[Route("api/base/serv2-type-view")]
[Authorize]
public partial class Serv2TypeViewController : ControllerBase
{
    private readonly IServ2TypeViewService _svc;
    public Serv2TypeViewController(IServ2TypeViewService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<Serv2TypeViewDto>> Page([FromQuery] PagedQuery q) => _svc.PageAsync(q, HttpContext.RequestAborted);

    [HttpGet("{id:long}")]
    public Task<Serv2TypeViewDto?> Get(long id) => _svc.GetAsync(id, HttpContext.RequestAborted);
}
