using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Api.Bzss.Filters;
using LinkWin.Serv.Base.Abstractions;
using LinkWin.Dtos.Base;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Serv.Bzss.Base;

namespace LinkWin.Api.Bzss.Controllers.Base;

[ApiController]
[Route("api/base/currencies")]
[Authorize]
public partial class CurrenciesController : ControllerBase
{
    private readonly ICurrencyService _svc;
    public CurrenciesController(ICurrencyService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<CurrencyDto>> Page([FromQuery] CurrencyQueryDto q) => _svc.PageAsync(q);

    [HttpGet("{id:long}")]
    public Task<CurrencyDto?> Get(long id) => _svc.GetAsync(id);

    [HttpPost]
    public Task<long> Create([FromBody] CurrencyCreateDto dto) => _svc.CreateAsync(dto);

    [HttpPut("{id:long}")]
    public Task Update(long id, [FromBody] CurrencyUpdateDto dto) => _svc.UpdateAsync(id, dto);

    [HttpDelete("{id:long}")]
    public Task Delete(long id) => _svc.DeleteAsync(id);
}
