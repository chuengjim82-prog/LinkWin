using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Serv.Bzss.Base;

namespace LinkWin.Api.Bzss.Controllers.Base;

[ApiController]
[Route("api/base/serv1-kind")]
[Authorize]
public partial class Serv1KindController : ControllerBase
{
    private readonly IServ1KindService _svc;
    public Serv1KindController(IServ1KindService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<Serv1KindDto>> Page([FromQuery] Serv1KindQueryDto q) => _svc.PageAsync(q, HttpContext.RequestAborted);

    [HttpGet("{id:long}")]
    public Task<Serv1KindDto?> Get(long id) => _svc.GetAsync(id, HttpContext.RequestAborted);

    [HttpPost]
    public Task<long> Create([FromBody] Serv1KindCreateDto dto) => _svc.CreateAsync(dto);

    [HttpPut("{id:long}")]
    public Task Update(long id, [FromBody] Serv1KindUpdateDto dto) => _svc.UpdateAsync(id, dto);

    [HttpDelete("{id:long}")]
    public Task Delete(long id) => _svc.DeleteAsync(id);
}
