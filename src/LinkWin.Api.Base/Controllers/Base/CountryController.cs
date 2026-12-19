using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Base;
using LinkWin.Serv.Base.Base;

namespace LinkWin.Api.Base.Controllers.Base;

[ApiController]
[Route("api/base/country")]
[Authorize]
public partial class CountryController : ControllerBase
{
    private readonly ICountryService _svc;
    public CountryController(ICountryService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<CountryDto>> Page([FromQuery] CountryQueryDto q) => _svc.PageAsync(q, HttpContext.RequestAborted);

    [HttpGet("{id:int}")]
    public Task<CountryDto?> Get(int id) => _svc.GetAsync(id, HttpContext.RequestAborted);

    [HttpPost]
    public Task<int> Create([FromBody] CountryCreateDto dto) => _svc.CreateAsync(dto);

    [HttpPut("{id:int}")]
    public Task Update(int id, [FromBody] CountryUpdateDto dto) => _svc.UpdateAsync(id, dto);

    [HttpDelete("{id:int}")]
    public Task Delete(int id) => _svc.DeleteAsync(id);
}
