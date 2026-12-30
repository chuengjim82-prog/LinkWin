using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Serv.Bzss.Base;

namespace LinkWin.Api.Bzss.Controllers.Base;

[ApiController]
[Route("api/base/serv4-item-attn")]
[Authorize]
public partial class Serv4ItemAttnController : ControllerBase
{
    private readonly IServ4ItemAttnService _svc;
    public Serv4ItemAttnController(IServ4ItemAttnService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<Serv4ItemAttnDto>> Page([FromQuery] Serv4ItemAttnQueryDto q) => _svc.PageAsync(q, HttpContext.RequestAborted);

    [HttpGet("{id:int}")]
    public Task<Serv4ItemAttnDto?> Get(int id) => _svc.GetAsync(id, HttpContext.RequestAborted);

    [HttpPost]
    public Task<int> Create([FromBody] Serv4ItemAttnCreateDto dto) => _svc.CreateAsync(dto);

    [HttpPut("{id:int}")]
    public Task Update(int id, [FromBody] Serv4ItemAttnUpdateDto dto) => _svc.UpdateAsync(id, dto);

    [HttpDelete("{id:int}")]
    public Task Delete(int id) => _svc.DeleteAsync(id);
}
