using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Serv.Bzss.Base;

namespace LinkWin.Api.Bzss.Controllers.Base;

[ApiController]
[Route("api/base/serv2-type")]
[Authorize]
public partial class Serv2TypeController : ControllerBase
{
    private readonly IServ2TypeService _svc;
    public Serv2TypeController(IServ2TypeService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<Serv2TypeDto>> Page([FromQuery] Serv2TypeQueryDto q) => _svc.PageAsync(q, HttpContext.RequestAborted);

    [HttpGet("{id:int}")]
    public Task<Serv2TypeDto?> Get(int id) => _svc.GetAsync(id, HttpContext.RequestAborted);

    [HttpPost]
    public Task<int> Create([FromBody] Serv2TypeCreateDto dto) => _svc.CreateAsync(dto);

    [HttpPut("{id:int}")]
    public Task Update(int id, [FromBody] Serv2TypeUpdateDto dto) => _svc.UpdateAsync(id, dto);

    [HttpDelete("{id:int}")]
    public Task Delete(int id) => _svc.DeleteAsync(id);
}
