using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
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
    public Task<PagedResult<ParameterDto>> Page([FromQuery] ParameterQueryDto q) => _svc.PageAsync(q, HttpContext.RequestAborted);

    [HttpGet("{id:int}")]
    public Task<ParameterDto?> Get(int id) => _svc.GetAsync(id, HttpContext.RequestAborted);

    [HttpPost]
    public Task<int> Create([FromBody] ParameterCreateDto dto) => _svc.CreateAsync(dto);

    [HttpPut("{id:int}")]
    public Task Update(int id, [FromBody] ParameterUpdateDto dto) => _svc.UpdateAsync(id, dto);

    [HttpDelete("{id:int}")]
    public Task Delete(int id) => _svc.DeleteAsync(id);
}
