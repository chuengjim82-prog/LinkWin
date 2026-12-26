using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Serv.Bzss.Base;

namespace LinkWin.Api.Bzss.Controllers.Finis;

[ApiController]
[Route("api/finis/fee-unit")]
[Authorize]
public partial class FeeUnitController : ControllerBase
{
    private readonly IFeeUnitService _svc;
    public FeeUnitController(IFeeUnitService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<FeeUnitDto>> Page([FromQuery] FeeUnitQueryDto q) => _svc.PageAsync(q, HttpContext.RequestAborted);

    [HttpGet("{id:int}")]
    public Task<FeeUnitDto?> Get(int id) => _svc.GetAsync(id, HttpContext.RequestAborted);

    [HttpPost]
    public Task<int> Create([FromBody] FeeUnitCreateDto dto) => _svc.CreateAsync(dto);

    [HttpPut("{id:int}")]
    public Task Update(int id, [FromBody] FeeUnitUpdateDto dto) => _svc.UpdateAsync(id, dto);

    [HttpDelete("{id:int}")]
    public Task Delete(int id) => _svc.DeleteAsync(id);
}
