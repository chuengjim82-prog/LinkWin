using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Basc;
using LinkWin.Serv.Bzss.Basc;

namespace LinkWin.Api.Bzss.Controllers.Basc;

[ApiController]
[Route("api/basc/option-kinds")]
[Authorize]
public partial class OptionKindsController : ControllerBase
{
    private readonly IOptionKindService _svc;
    public OptionKindsController(IOptionKindService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<OptionKindDto>> Page([FromQuery] OptionKindQueryDto q) => _svc.PageAsync(q, HttpContext.RequestAborted);

    [HttpGet("{id:long}")]
    public Task<OptionKindDto?> Get(long id) => _svc.GetAsync(id, HttpContext.RequestAborted);

    [HttpPost]
    public Task<long> Create([FromBody] OptionKindCreateDto dto) => _svc.CreateAsync(dto);

    [HttpPut("{id:long}")]
    public Task Update(long id, [FromBody] OptionKindUpdateDto dto) => _svc.UpdateAsync(id, dto);

    [HttpDelete("{id:long}")]
    public Task Delete(long id) => _svc.DeleteAsync(id);
}
