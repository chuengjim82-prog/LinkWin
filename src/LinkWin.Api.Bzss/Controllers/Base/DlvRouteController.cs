using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Serv.Bzss.Base;

namespace LinkWin.Api.Bzss.Controllers.Base;

[ApiController]
[Route("api/base/dlv-route")]
[Authorize]
public partial class DlvRouteController : ControllerBase
{
    private readonly IDlvRouteService _svc;
    public DlvRouteController(IDlvRouteService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<DlvRouteDto>> Page([FromQuery] DlvRouteQueryDto q) => _svc.PageAsync(q, HttpContext.RequestAborted);

    [HttpGet("ports")]
    public Task<List<DlvRoutePortDto>> Ports([FromQuery] int countryId) =>
        _svc.AvailablePortsAsync(countryId, HttpContext.RequestAborted);

    [HttpGet("{id:int}")]
    public Task<DlvRouteDto?> Get(int id) => _svc.GetAsync(id, HttpContext.RequestAborted);

    [HttpPost]
    public Task<int> Create([FromBody] DlvRouteCreateDto dto) => _svc.CreateAsync(dto);

    [HttpPut("{id:int}")]
    public Task Update(int id, [FromBody] DlvRouteUpdateDto dto) => _svc.UpdateAsync(id, dto);

    [HttpDelete("{id:int}")]
    public Task Delete(int id) => _svc.DeleteAsync(id);
}
