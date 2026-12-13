using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Base;
using LinkWin.Serv.Base.Base;

namespace LinkWin.Api.Base.Controllers.Base;

[ApiController]
[Route("api/base/serv-cost")]
[Authorize]
public partial class ServCostController : ControllerBase
{
    private readonly IServCostService _svc;
    public ServCostController(IServCostService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<ServCostDto>> Page([FromQuery] ServCostQueryDto q) => _svc.PageAsync(q);

    [HttpGet("{id:long}")]
    public Task<ServCostDto?> Get(long id) => _svc.GetAsync(id);

    [HttpPost]
    public Task<long> Create([FromBody] ServCostCreateDto dto) => _svc.CreateAsync(dto);

    [HttpPut("{id:long}")]
    public Task Update(long id, [FromBody] ServCostUpdateDto dto) => _svc.UpdateAsync(id, dto);

    [HttpDelete("{id:long}")]
    public Task Delete(long id) => _svc.DeleteAsync(id);
}
