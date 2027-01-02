using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Fmis.Base;
using LinkWin.Serv.Fmis.Base;

namespace LinkWin.Api.Fmis.Controllers.Base;

[ApiController]
[Route("api/base/account-fund")]
[Authorize]
public partial class AccountFundController : ControllerBase
{
    private readonly IAccountFundService _svc;
    public AccountFundController(IAccountFundService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<AccountFundDto>> Page([FromQuery] AccountFundQueryDto q) => _svc.PageAsync(q, HttpContext.RequestAborted);

    [HttpGet("{id:int}")]
    public Task<AccountFundDto?> Get(int id) => _svc.GetAsync(id, HttpContext.RequestAborted);

    [HttpGet("choices")]
    public Task<List<AccountFundChoiceDto>> Choices(CancellationToken ct) => _svc.ChoicesAsync(ct);

    [HttpPost]
    public Task<int> Create([FromBody] AccountFundCreateDto dto) => _svc.CreateAsync(dto);

    [HttpPut("{id:int}")]
    public Task Update(int id, [FromBody] AccountFundUpdateDto dto) => _svc.UpdateAsync(id, dto);

    [HttpDelete("{id:int}")]
    public Task Delete(int id, [FromQuery] string rowVer) => _svc.DeleteAsync(id, rowVer);
}
