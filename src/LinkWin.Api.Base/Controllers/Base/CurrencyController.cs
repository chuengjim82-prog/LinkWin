using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Base;
using LinkWin.Serv.Base.Base;

namespace LinkWin.Api.Base.Controllers.Base;

[ApiController]
[Route("api/base/currency")]
[Authorize]
public partial class CurrencyController : ControllerBase
{
    private readonly ICurrencyService _svc;
    public CurrencyController(ICurrencyService svc) => _svc = svc;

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
