using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Serv.Bzss.Base;

namespace LinkWin.Api.Bzss.Controllers.Base;

[ApiController]
[Route("api/base/services")]
[Authorize]
public partial class ServicesController : ControllerBase
{
    private readonly IServicesService _svc;
    public ServicesController(IServicesService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<ServicesDto>> Page([FromQuery] ServicesQueryDto q) => _svc.PageAsync(q, HttpContext.RequestAborted);

    [HttpGet("{id:int}")]
    public Task<ServicesDto?> Get(int id) => _svc.GetAsync(id, HttpContext.RequestAborted);

    [HttpGet("expand")]
    public Task<List<OrderServicePartDto>> ExpandAsync(int servKindId, int servNameId, int? servTypeId, CancellationToken ct = default)
        => _svc.ExpandAsync(servKindId, servNameId, servTypeId, HttpContext.RequestAborted);

    [HttpPost]
    public Task<int> Create([FromBody] ServicesWriteDto dto) => _svc.CreateAsync(dto);

    [HttpPost("append/{servNameId:int}")]
    public Task Append(int servNameId, [FromBody] int[] servItemIds)
        => _svc.AppendAsync(servNameId, servItemIds);

    [HttpPut("{id:int}")]
    public Task Update(int id, [FromBody] ServicesWriteDto dto) => _svc.UpdateAsync(id, dto);

    [HttpDelete("{id:int}")]
    public Task Delete(int id) => _svc.DeleteAsync(id);
}
