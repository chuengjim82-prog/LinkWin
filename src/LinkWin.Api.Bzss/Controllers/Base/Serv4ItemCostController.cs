using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Serv.Bzss.Base;

namespace LinkWin.Api.Bzss.Controllers.Base;

[ApiController]
[Route("api/base/serv4-item-cost")]
[Authorize]
public partial class Serv4ItemCostController : ControllerBase
{
    [HttpPost("batch")]
    public Task<int[]> CreateBatch([FromBody] Serv4ItemCostBatchCreateDto dto) => _svc.CreateBatchAsync(dto);

    private readonly IServ4ItemCostService _svc;
    public Serv4ItemCostController(IServ4ItemCostService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<Serv4ItemCostDto>> Page([FromQuery] Serv4ItemCostQueryDto q) => _svc.PageAsync(q, HttpContext.RequestAborted);

    [HttpGet("{id:int}")]
    public Task<Serv4ItemCostDto?> Get(int id) => _svc.GetAsync(id, HttpContext.RequestAborted);

    [HttpPost]
    public Task<int> Create([FromBody] Serv4ItemCostCreateDto dto) => _svc.CreateAsync(dto);

    [HttpPut("{id:int}")]
    public Task Update(int id, [FromBody] Serv4ItemCostUpdateDto dto) => _svc.UpdateAsync(id, dto);

    [HttpDelete("{id:int}")]
    public Task Delete(int id) => _svc.DeleteAsync(id);
}
