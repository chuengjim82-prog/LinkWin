using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Base;
using LinkWin.Serv.Base.Base;

namespace LinkWin.Api.Base.Controllers.Base;

[ApiController]
[Route("api/base/serv-kind")]
[Authorize]
public partial class ServKindController : ControllerBase
{
    private readonly IServKindService _svc;
    public ServKindController(IServKindService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<ServKindDto>> Page([FromQuery] ServKindQueryDto q) => _svc.PageAsync(q);

    [HttpGet("{id:long}")]
    public Task<ServKindDto?> Get(long id) => _svc.GetAsync(id);

    [HttpPost]
    public Task<long> Create([FromBody] ServKindCreateDto dto) => _svc.CreateAsync(dto);

    [HttpPut("{id:long}")]
    public Task Update(long id, [FromBody] ServKindUpdateDto dto) => _svc.UpdateAsync(id, dto);

    [HttpDelete("{id:long}")]
    public Task Delete(long id) => _svc.DeleteAsync(id);
}
