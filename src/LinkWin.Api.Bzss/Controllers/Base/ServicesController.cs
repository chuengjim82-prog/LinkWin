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

    [HttpGet("{id:long}")]
    public Task<ServicesDto?> Get(long id) => _svc.GetAsync(id, HttpContext.RequestAborted);

    [HttpGet("expand")]
    public Task<List<OrderServicePartDto>> ExpandAsync(long servKindId, long servNameId, long? servTypeId, CancellationToken ct = default)
        => _svc.ExpandAsync(servKindId, servNameId, servTypeId, HttpContext.RequestAborted);

    [HttpPost]
    public Task<long> Create([FromBody] ServicesWriteDto dto) => _svc.CreateAsync(dto);

    [HttpPost("append/{servNameId:long}")]
    public Task Append(long servNameId, [FromBody] long[] servItemIds)
        => _svc.AppendAsync(servNameId, servItemIds);

    [HttpPut("{id:long}")]
    public Task Update(long id, [FromBody] ServicesWriteDto dto) => _svc.UpdateAsync(id, dto);

    [HttpDelete("{id:long}")]
    public Task Delete(long id) => _svc.DeleteAsync(id);
}
