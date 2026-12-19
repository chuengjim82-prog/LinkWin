using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.FinsCg;
using LinkWin.Serv.Bzss.FinsCg;

namespace LinkWin.Api.Bzss.Controllers.FinsCg;

[ApiController]
[Route("api/finscg/bj-tpl-infos")]
[Authorize]
public partial class BjTplInfosController : ControllerBase
{
    private readonly IBjTplInfoService _svc;
    public BjTplInfosController(IBjTplInfoService svc) => _svc = svc;

    [HttpPost("search")]
    public Task<PagedResult<BjTplInfoDto>> Search([FromBody] BjTplInfoQueryDto q) => _svc.PageAsync(q, HttpContext.RequestAborted);

    [HttpGet]
    public Task<PagedResult<BjTplInfoDto>> Page([FromQuery] BjTplInfoQueryDto q) => _svc.PageAsync(q, HttpContext.RequestAborted);

    [HttpGet("{id:int}")]
    public Task<BjTplInfoDto?> Get(int id) => _svc.GetAsync(id, HttpContext.RequestAborted);

    [HttpPost]
    public Task<int> Create([FromBody] BjTplInfoCreateDto dto) => _svc.CreateAsync(dto);

    [HttpPut("{id:int}")]
    public Task Update(int id, [FromBody] BjTplInfoUpdateDto dto) => _svc.UpdateAsync(id, dto);

    [HttpDelete("{id:int}")]
    public Task Delete(int id) => _svc.DeleteAsync(id);
}
