using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Serv.Bzss.Base;

namespace LinkWin.Api.Bzss.Controllers.Base;

[ApiController]
[Route("api/base/serv-attn")]
[Authorize]
public partial class ServAttnController : ControllerBase
{
    private readonly IServAttnService _svc;
    public ServAttnController(IServAttnService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<ServAttnDto>> Page([FromQuery] ServAttnQueryDto q) => _svc.PageAsync(q);

    [HttpGet("{id:long}")]
    public Task<ServAttnDto?> Get(long id) => _svc.GetAsync(id);

    [HttpPost]
    public Task<long> Create([FromBody] ServAttnCreateDto dto) => _svc.CreateAsync(dto);

    [HttpPut("{id:long}")]
    public Task Update(long id, [FromBody] ServAttnUpdateDto dto) => _svc.UpdateAsync(id, dto);

    [HttpDelete("{id:long}")]
    public Task Delete(long id) => _svc.DeleteAsync(id);
}
