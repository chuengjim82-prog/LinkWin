using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.FinsCg;
using LinkWin.Serv.Bzss.FinsCg;

namespace LinkWin.Api.Bzss.Controllers.FinsCg;

[ApiController]
[Route("api/finscg/bj-tpl-item")]
[Authorize]
public partial class BjTplItemController : ControllerBase
{
    private readonly IBjTplItemService _svc;
    public BjTplItemController(IBjTplItemService svc) => _svc = svc;

    [HttpGet("route-options")]
    public Task<List<LinkWin.Dtos.Bzss.Base.DlvPriceOptionDto>> RouteOptions(
        [FromServices] LinkWin.Serv.Bzss.Base.IDlvStationService stations) =>
        stations.PricingOptionsAsync(HttpContext.RequestAborted);

    [HttpGet]
    public Task<PagedResult<BjTplItemDto>> Page([FromQuery] BjTplItemQueryDto q) => _svc.PageAsync(q, HttpContext.RequestAborted);

    [HttpGet("{id:int}")]
    public Task<BjTplItemDto?> Get(int id) => _svc.GetAsync(id, HttpContext.RequestAborted);

    [HttpPost("batch")]
    public Task<List<BjTplItemDto>> CreateBatch([FromBody] List<BjTplItemCreateDto> input) =>
        _svc.CreateBatchAsync(input);

    [HttpPost]
    public Task<int> Create([FromBody] BjTplItemCreateDto dto) => _svc.CreateAsync(dto);

    [HttpPut("{id:int}")]
    public Task Update(int id, [FromBody] BjTplItemUpdateDto dto) => _svc.UpdateAsync(id, dto);

    [HttpDelete("{id:int}")]
    public Task Delete(int id) => _svc.DeleteAsync(id);
}
