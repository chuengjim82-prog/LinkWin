using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Serv.Bzss.Base;

namespace LinkWin.Api.Bzss.Controllers.Base;

[ApiController]
[Route("api/base/serv3-name-view")]
[Authorize]
public partial class Serv3NameViewController : ControllerBase
{
    private readonly IServ3NameViewService _svc;
    public Serv3NameViewController(IServ3NameViewService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<Serv3NameViewDto>> Page([FromQuery] PagedQuery q) => _svc.PageAsync(q, HttpContext.RequestAborted);

    [HttpGet("{id:long}")]
    public Task<Serv3NameViewDto?> Get(long id) => _svc.GetAsync(id, HttpContext.RequestAborted);
}
