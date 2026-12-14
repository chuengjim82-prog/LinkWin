using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Serv.Bzss.Base;

namespace LinkWin.Api.Bzss.Controllers.Base;

[ApiController]
[Route("api/base/serv-type")]
[Authorize]
public partial class ServTypeController : ControllerBase
{
    private readonly IServTypeService _svc;
    public ServTypeController(IServTypeService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<ServTypeDto>> Page([FromQuery] ServTypeQueryDto q) => _svc.PageAsync(q);

    [HttpGet("{id:long}")]
    public Task<ServTypeDto?> Get(long id) => _svc.GetAsync(id);

    [HttpPost]
    public Task<long> Create([FromBody] ServTypeCreateDto dto) => _svc.CreateAsync(dto);

    [HttpPut("{id:long}")]
    public Task Update(long id, [FromBody] ServTypeUpdateDto dto) => _svc.UpdateAsync(id, dto);

    [HttpDelete("{id:long}")]
    public Task Delete(long id) => _svc.DeleteAsync(id);
}
