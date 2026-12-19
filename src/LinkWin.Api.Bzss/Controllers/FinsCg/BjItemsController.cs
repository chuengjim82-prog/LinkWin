using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.FinsCg;
using LinkWin.Serv.Bzss.FinsCg;

namespace LinkWin.Api.Bzss.Controllers.FinsCg;

[ApiController]
[Route("api/finscg/bj-items")]
[Authorize]
public partial class BjItemsController : ControllerBase
{
    private readonly IBjItemService _svc;
    public BjItemsController(IBjItemService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<BjItemDto>> Page([FromQuery] BjItemQueryDto q) => _svc.PageAsync(q, HttpContext.RequestAborted);

    [HttpGet("{id:long}")]
    public Task<BjItemDto?> Get(long id) => _svc.GetAsync(id, HttpContext.RequestAborted);

    [HttpPost]
    public Task<long> Create([FromBody] BjItemCreateDto dto) => _svc.CreateAsync(dto);

    [HttpPut("{id:long}")]
    public Task Update(long id, [FromBody] BjItemUpdateDto dto) => _svc.UpdateAsync(id, dto);

    [HttpDelete("{id:long}")]
    public Task Delete(long id) => _svc.DeleteAsync(id);
}
