using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Basc;
using LinkWin.Serv.Base.Basc;

namespace LinkWin.Api.Base.Controllers.Basc;

[ApiController]
[Route("api/basc/cities")]
[Authorize]
public partial class CitiesController : ControllerBase
{
    private readonly ICityService _svc;
    public CitiesController(ICityService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<CityDto>> Page([FromQuery] CityQueryDto q) => _svc.PageAsync(q, HttpContext.RequestAborted);

    [HttpGet("{id:int}")]
    public Task<CityDto?> Get(int id) => _svc.GetAsync(id, HttpContext.RequestAborted);

    [HttpPost]
    public Task<int> Create([FromBody] CityCreateDto dto) => _svc.CreateAsync(dto);

    [HttpPut("{id:int}")]
    public Task Update(int id, [FromBody] CityUpdateDto dto) => _svc.UpdateAsync(id, dto);

    [HttpDelete("{id:int}")]
    public Task Delete(int id) => _svc.DeleteAsync(id);
}
