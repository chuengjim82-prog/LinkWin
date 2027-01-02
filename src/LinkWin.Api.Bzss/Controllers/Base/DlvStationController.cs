using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Serv.Bzss.Base;

namespace LinkWin.Api.Bzss.Controllers.Base;

[ApiController]
[Route("api/base/dlv-station")]
[Authorize]
public partial class DlvStationController : ControllerBase
{
    private readonly IDlvStationService _svc;
    public DlvStationController(IDlvStationService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<DlvStationDto>> Page([FromQuery] DlvStationQueryDto q) => _svc.PageAsync(q, HttpContext.RequestAborted);

    [HttpGet("routes")]
    public Task<List<DlvStationOptionDto>> Routes() => _svc.RoutesAsync(HttpContext.RequestAborted);

    [HttpGet("stations")]
    public Task<List<DlvStationOptionDto>> Stations([FromQuery] int dlvRouteId) =>
        _svc.StationsAsync(dlvRouteId, HttpContext.RequestAborted);

    [HttpGet("{id:int}")]
    public Task<DlvStationDto?> Get(int id) => _svc.GetAsync(id, HttpContext.RequestAborted);

    [HttpPost]
    public Task<int> Create([FromBody] DlvStationCreateDto dto) => _svc.CreateAsync(dto);

    [HttpPut("{id:int}")]
    public Task Update(int id, [FromBody] DlvStationUpdateDto dto) => _svc.UpdateAsync(id, dto);

    [HttpDelete("{id:int}")]
    public Task Delete(int id) => _svc.DeleteAsync(id);
}
