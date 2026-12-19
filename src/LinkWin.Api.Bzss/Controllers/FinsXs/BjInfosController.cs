using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.FinsXs;
using LinkWin.Serv.Bzss.FinsXs;

namespace LinkWin.Api.Bzss.Controllers.FinsXs;

[ApiController]
[Route("api/finsxs/bj-infos")]
[Authorize]
public partial class BjInfosController : ControllerBase
{
    private readonly IBjInfoService _svc;
    public BjInfosController(IBjInfoService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<BjInfoDto>> Page([FromQuery] BjInfoQueryDto q) => _svc.PageAsync(q, HttpContext.RequestAborted);

    [HttpGet("{id:long}")]
    public Task<BjInfoDto?> Get(long id) => _svc.GetAsync(id, HttpContext.RequestAborted);

    [HttpPost]
    public Task<long> Create([FromBody] BjInfoCreateDto dto) => _svc.CreateAsync(dto);

    [HttpPut("{id:long}")]
    public Task Update(long id, [FromBody] BjInfoUpdateDto dto) => _svc.UpdateAsync(id, dto);

    [HttpDelete("{id:long}")]
    public Task Delete(long id) => _svc.DeleteAsync(id);
}
