using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Basc;
using LinkWin.Serv.Base.Basc;

namespace LinkWin.Api.Base.Controllers.Basc;

[ApiController]
[Route("api/basc/currencies")]
[Authorize]
public partial class CurrenciesController : ControllerBase
{
    private readonly ICurrencyService _svc;
    public CurrenciesController(ICurrencyService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<CurrencyDto>> Page([FromQuery] CurrencyQueryDto q) => _svc.PageAsync(q, HttpContext.RequestAborted);

    [HttpGet("{id:int}")]
    public Task<CurrencyDto?> Get(int id) => _svc.GetAsync(id, HttpContext.RequestAborted);

    [HttpPost]
    public Task<int> Create([FromBody] CurrencyCreateDto dto) => _svc.CreateAsync(dto);

    [HttpPut("{id:int}")]
    public Task Update(int id, [FromBody] CurrencyUpdateDto dto) => _svc.UpdateAsync(id, dto);

    [HttpDelete("{id:int}")]
    public Task Delete(int id) => _svc.DeleteAsync(id);
}
