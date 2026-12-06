using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Api.Bzss.Filters;
using LinkWin.Serv.Base.Abstractions;
using LinkWin.Dtos.Base;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Serv.Bzss.Base;

namespace LinkWin.Api.Bzss.Controllers.Base;

[ApiController]
[Route("api/base/countries")]
[Authorize]
public partial class CountriesController : ControllerBase
{
    private readonly ICountryService _svc;
    public CountriesController(ICountryService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<CountryDto>> Page([FromQuery] CountryQueryDto q) => _svc.PageAsync(q);

    [HttpGet("{id:long}")]
    public Task<CountryDto?> Get(long id) => _svc.GetAsync(id);

    [HttpPost]
    public Task<long> Create([FromBody] CountryCreateDto dto) => _svc.CreateAsync(dto);

    [HttpPut("{id:long}")]
    public Task Update(long id, [FromBody] CountryUpdateDto dto) => _svc.UpdateAsync(id, dto);

    [HttpDelete("{id:long}")]
    public Task Delete(long id) => _svc.DeleteAsync(id);
}
