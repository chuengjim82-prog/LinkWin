using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;
using LinkWin.Serv.Base.Auth;

namespace LinkWin.Api.Base.Controllers.Auth;

[ApiController]
[Route("api/auth/crud-infos")]
[Authorize(Policy = "AccountAdmin")]
public partial class CrudInfosController : ControllerBase
{
    private readonly ICrudInfoService _svc;
    public CrudInfosController(ICrudInfoService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<CrudInfoDto>> Page([FromQuery] CrudInfoQueryDto q) => _svc.PageAsync(q, HttpContext.RequestAborted);

    [HttpGet("{id:int}")]
    public Task<CrudInfoDto?> Get(int id) => _svc.GetAsync(id, HttpContext.RequestAborted);

    [HttpPost]
    public Task<int> Create([FromBody] CrudInfoCreateDto dto) => _svc.CreateAsync(dto);

    [HttpPut("{id:int}")]
    public Task Update(int id, [FromBody] CrudInfoUpdateDto dto) => _svc.UpdateAsync(id, dto);

    [HttpDelete("{id:int}")]
    public Task Delete(int id) => _svc.DeleteAsync(id);
}
