using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Serv.Bzss.Base;

namespace LinkWin.Api.Bzss.Controllers.Base;

[ApiController]
[Route("api/base/consignee")]
[Authorize]
public partial class ConsigneeController : ControllerBase
{
    private readonly IConsigneeService _svc;
    public ConsigneeController(IConsigneeService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<ConsigneeDto>> Page([FromQuery] ConsigneeQueryDto q) => _svc.PageAsync(q, HttpContext.RequestAborted);

    [HttpGet("{id:long}")]
    public Task<ConsigneeDto?> Get(long id) => _svc.GetAsync(id, HttpContext.RequestAborted);

    [HttpPost]
    public Task<long> Create([FromBody] ConsigneeCreateDto dto) => _svc.CreateAsync(dto);

    [HttpPut("{id:long}")]
    public Task Update(long id, [FromBody] ConsigneeUpdateDto dto) => _svc.UpdateAsync(id, dto);

    [HttpPut("files/{fileId:long}")]
    public Task BindFile(long fileId, [FromBody] ConsigneeFileBindDto dto) => _svc.BindFileAsync(fileId, dto);

    [HttpDelete("{id:long}")]
    public Task Delete(long id) => _svc.DeleteAsync(id);
}
