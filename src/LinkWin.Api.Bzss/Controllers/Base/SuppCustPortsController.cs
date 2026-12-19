using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Serv.Bzss.Base;

namespace LinkWin.Api.Bzss.Controllers.Base;

[ApiController]
[Route("api/base/supp-cust-port")]
[Authorize]
public class SuppCustPortsController : ControllerBase
{
    private readonly ISuppCustPortService _svc;
    public SuppCustPortsController(ISuppCustPortService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<SuppCustPortDto>> Page([FromQuery] SuppCustPortQueryDto q) => _svc.PageAsync(q, HttpContext.RequestAborted);
}
