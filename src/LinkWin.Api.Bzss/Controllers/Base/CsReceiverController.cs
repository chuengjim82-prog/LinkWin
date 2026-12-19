using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Serv.Bzss.Base;

namespace LinkWin.Api.Bzss.Controllers.Base;

[ApiController]
[Route("api/base/cs-receiver")]
[Authorize]
public partial class CsReceiverController : ControllerBase
{
    private readonly ICsReceiverService _svc;
    public CsReceiverController(ICsReceiverService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<CsReceiverDto>> Page([FromQuery] CsReceiverQueryDto q) => _svc.PageAsync(q, HttpContext.RequestAborted);

    [HttpGet("{id:long}")]
    public Task<CsReceiverDto?> Get(long id) => _svc.GetAsync(id, HttpContext.RequestAborted);

    [HttpPost]
    public Task<long> Create([FromBody] CsReceiverCreateDto dto) => _svc.CreateAsync(dto);

    [HttpPut("{id:long}")]
    public Task Update(long id, [FromBody] CsReceiverUpdateDto dto) => _svc.UpdateAsync(id, dto);

    [HttpDelete("{id:long}")]
    public Task Delete(long id) => _svc.DeleteAsync(id);
}
