using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Serv.Bzss.Base;

namespace LinkWin.Api.Bzss.Controllers.Base;

[ApiController]
[Route("api/base/services-view")]
[Authorize]
public partial class ServicesViewController : ControllerBase
{
    private readonly IServicesViewService _svc;
    public ServicesViewController(IServicesViewService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<ServicesViewDto>> Page([FromQuery] ServicesQueryDto q) => _svc.PageAsync(q, HttpContext.RequestAborted);

    [HttpGet("{id:long}")]
    public Task<ServicesViewDto?> Get(long id) => _svc.GetAsync(id, HttpContext.RequestAborted);
}
