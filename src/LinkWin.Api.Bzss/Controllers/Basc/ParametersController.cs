using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Api.Bzss.Filters;
using LinkWin.Serv.Base.Abstractions;
using LinkWin.Dtos.Base;
using LinkWin.Dtos.Bzss.Basc;
using LinkWin.Serv.Bzss.Basc;

namespace LinkWin.Api.Bzss.Controllers.Basc;

[ApiController]
[Route("api/basc/parameters")]
[Authorize]
public partial class ParametersController : ControllerBase
{
    private readonly IParameterService _svc;
    public ParametersController(IParameterService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<ParameterDto>> Page([FromQuery] ParameterQueryDto q) => _svc.PageAsync(q);

    [HttpGet("{id:long}")]
    public Task<ParameterDto?> Get(long id) => _svc.GetAsync(id);

    [HttpPost]
    public Task<long> Create([FromBody] ParameterCreateDto dto) => _svc.CreateAsync(dto);

    [HttpPut("{id:long}")]
    public Task Update(long id, [FromBody] ParameterUpdateDto dto) => _svc.UpdateAsync(id, dto);

    [HttpDelete("{id:long}")]
    public Task Delete(long id) => _svc.DeleteAsync(id);
}
