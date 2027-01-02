using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.FinsCg;
using LinkWin.Serv.Bzss.FinsCg;

namespace LinkWin.Api.Bzss.Controllers.FinsCg;

[ApiController]
[Route("api/finscg/bj-item")]
[Authorize]
public partial class BjItemController : ControllerBase
{
    private readonly IBjItemService _svc;
    public BjItemController(IBjItemService svc) => _svc = svc;

    [HttpGet("route-options")]
    public Task<List<LinkWin.Dtos.Bzss.Base.DlvPriceOptionDto>> RouteOptions(
        [FromServices] LinkWin.Serv.Bzss.Base.IDlvStationService stations) =>
        stations.PricingOptionsAsync(HttpContext.RequestAborted);

    [HttpGet]
    public Task<PagedResult<BjItemDto>> Page([FromQuery] BjItemQueryDto q) => _svc.PageAsync(q, HttpContext.RequestAborted);

    [HttpGet("{id:int}")]
    public Task<BjItemDto?> Get(int id) => _svc.GetAsync(id, HttpContext.RequestAborted);

    [HttpPost("batch")]
    public Task<List<BjItemDto>> CreateBatch([FromBody] List<BjItemCreateDto> input) =>
        _svc.CreateBatchAsync(input);

    [HttpPost]
    public Task<int> Create([FromBody] BjItemCreateDto dto) => _svc.CreateAsync(dto);

    [HttpPut("{id:int}")]
    public Task Update(int id, [FromBody] BjItemUpdateDto dto) => _svc.UpdateAsync(id, dto);

    [HttpDelete("{id:int}")]
    public Task Delete(int id) => _svc.DeleteAsync(id);
}
