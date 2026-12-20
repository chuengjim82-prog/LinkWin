using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Order;
using LinkWin.Serv.Bzss.Order;

namespace LinkWin.Api.Bzss.Controllers.Order;

[ApiController]
[Route("api/order/def-status")]
[Authorize]
public class DefStatusController : ControllerBase
{
    private readonly IDefStatusService _svc;
    public DefStatusController(IDefStatusService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<DefStatusDto>> Page([FromQuery] DefStatusQueryDto q) => _svc.PageAsync(q, HttpContext.RequestAborted);

    [HttpGet("{id:int}")]
    public Task<DefStatusDto?> Get(int id) => _svc.GetAsync(id, HttpContext.RequestAborted);

    [HttpPost]
    public Task<int> Create([FromBody] DefStatusCreateDto dto) => _svc.CreateAsync(dto);

    [HttpPut("{id:int}")]
    public Task Update(int id, [FromBody] DefStatusUpdateDto dto) => _svc.UpdateAsync(id, dto);

    [HttpDelete("{id:int}")]
    public Task Delete(int id) => _svc.DeleteAsync(id);
}
