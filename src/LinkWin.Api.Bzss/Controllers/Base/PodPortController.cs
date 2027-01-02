using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Serv.Bzss.Base;

namespace LinkWin.Api.Bzss.Controllers.Base;

[ApiController]
[Route("api/base/pod-port")]
[Authorize]
public partial class PodPortController : ControllerBase
{
    private readonly IPodPortService _svc;
    public PodPortController(IPodPortService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<PodPortDto>> Page([FromQuery] PodPortQueryDto q) => _svc.PageAsync(q, HttpContext.RequestAborted);

    [HttpGet("{id:int}")]
    public Task<PodPortDto?> Get(int id) => _svc.GetAsync(id, HttpContext.RequestAborted);

    [HttpPost]
    public Task<int> Create([FromBody] PodPortCreateDto dto) => _svc.CreateAsync(dto);

    [HttpPut("{id:int}")]
    public Task Update(int id, [FromBody] PodPortUpdateDto dto) => _svc.UpdateAsync(id, dto);

    [HttpDelete("{id:int}")]
    public Task Delete(int id) => _svc.DeleteAsync(id);
}
