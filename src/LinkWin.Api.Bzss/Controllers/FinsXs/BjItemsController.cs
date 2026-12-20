using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.FinsXs;
using LinkWin.Serv.Bzss.FinsXs;

namespace LinkWin.Api.Bzss.Controllers.FinsXs;

[ApiController]
[Route("api/finsxs/bj-items")]
[Authorize]
public partial class BjItemsController : ControllerBase
{
    private readonly IBjItemService _svc;
    public BjItemsController(IBjItemService svc) => _svc = svc;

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
