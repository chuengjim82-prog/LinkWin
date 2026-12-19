using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.FinsCg;
using LinkWin.Serv.Bzss.FinsCg;

namespace LinkWin.Api.Bzss.Controllers.FinsCg;

[ApiController]
[Route("api/finscg/bj-tpl-items")]
[Authorize]
public partial class BjTplItemsController : ControllerBase
{
    private readonly IBjTplItemService _svc;
    public BjTplItemsController(IBjTplItemService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<BjTplItemDto>> Page([FromQuery] BjTplItemQueryDto q) => _svc.PageAsync(q, HttpContext.RequestAborted);

    [HttpGet("{id:long}")]
    public Task<BjTplItemDto?> Get(long id) => _svc.GetAsync(id, HttpContext.RequestAborted);

    [HttpPost]
    public Task<long> Create([FromBody] BjTplItemCreateDto dto) => _svc.CreateAsync(dto);

    [HttpPut("{id:long}")]
    public Task Update(long id, [FromBody] BjTplItemUpdateDto dto) => _svc.UpdateAsync(id, dto);

    [HttpDelete("{id:long}")]
    public Task Delete(long id) => _svc.DeleteAsync(id);
}
