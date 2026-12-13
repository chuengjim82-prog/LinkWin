using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Base;
using LinkWin.Serv.Base.Base;

namespace LinkWin.Api.Base.Controllers.Base;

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
