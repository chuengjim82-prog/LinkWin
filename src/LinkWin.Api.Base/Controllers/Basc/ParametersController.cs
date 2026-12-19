using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Dtos.Base.Basc;
using LinkWin.Serv.Base.Basc;

namespace LinkWin.Api.Base.Controllers.Basc;

[ApiController]
[Route("api/basc/parameters")]
[Authorize(Policy = "ParameterAdmin")]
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
