using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Serv.Bzss.Base;

namespace LinkWin.Api.Bzss.Controllers.Base;

[ApiController]
[Route("api/base/serv-type-view")]
[Authorize]
public partial class ServTypeViewController : ControllerBase
{
    private readonly IServTypeViewService _svc;
    public ServTypeViewController(IServTypeViewService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<ServTypeViewDto>> Page([FromQuery] PagedQuery q) => _svc.PageAsync(q);

    [HttpGet("{id:long}")]
    public Task<ServTypeViewDto?> Get(long id) => _svc.GetAsync(id);
}
