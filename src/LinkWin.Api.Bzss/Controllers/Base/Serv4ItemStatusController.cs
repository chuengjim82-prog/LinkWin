using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Serv.Bzss.Base;

namespace LinkWin.Api.Bzss.Controllers.Base;

[ApiController]
[Route("api/base/serv4-item-status")]
[Authorize]
public partial class Serv4ItemStatusController : ControllerBase
{
    private readonly IServ4ItemStatusService _svc;
    public Serv4ItemStatusController(IServ4ItemStatusService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<Serv4ItemStatusDto>> Page([FromQuery] Serv4ItemStatusQueryDto q) => _svc.PageAsync(q, HttpContext.RequestAborted);

    [HttpGet("{id:int}")]
    public Task<Serv4ItemStatusDto?> Get(int id) => _svc.GetAsync(id, HttpContext.RequestAborted);

    [HttpPost]
    public Task<int> Create([FromBody] Serv4ItemStatusCreateDto dto) => _svc.CreateAsync(dto);

    [HttpPut("{id:int}")]
    public Task Update(int id, [FromBody] Serv4ItemStatusUpdateDto dto) => _svc.UpdateAsync(id, dto);

    [HttpDelete("{id:int}")]
    public Task Delete(int id) => _svc.DeleteAsync(id);
}
