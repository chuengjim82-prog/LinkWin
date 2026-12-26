using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Serv.Bzss.Base;

namespace LinkWin.Api.Bzss.Controllers.Finis;

[ApiController]
[Route("api/finis/fee-item-x")]
[Authorize]
public partial class FeeItemXController : ControllerBase
{
    [HttpPost("batch")]
    public Task<int[]> CreateBatch([FromBody] FeeItemXBatchCreateDto dto) => _svc.CreateBatchAsync(dto);

    private readonly IFeeItemXService _svc;
    public FeeItemXController(IFeeItemXService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<FeeItemXDto>> Page([FromQuery] FeeItemXQueryDto q) => _svc.PageAsync(q, HttpContext.RequestAborted);

    [HttpGet("{id:int}")]
    public Task<FeeItemXDto?> Get(int id) => _svc.GetAsync(id, HttpContext.RequestAborted);

    [HttpPost]
    public Task<int> Create([FromBody] FeeItemXCreateDto dto) => _svc.CreateAsync(dto);

    [HttpPut("{id:int}")]
    public Task Update(int id, [FromBody] FeeItemXUpdateDto dto) => _svc.UpdateAsync(id, dto);

    [HttpDelete("{id:int}")]
    public Task Delete(int id) => _svc.DeleteAsync(id);
}
