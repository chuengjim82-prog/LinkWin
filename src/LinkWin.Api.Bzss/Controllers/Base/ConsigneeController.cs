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

    [HttpGet("{id:int}")]
    public Task<ConsigneeDto?> Get(int id) => _svc.GetAsync(id, HttpContext.RequestAborted);

    [HttpPost]
    public Task<int> Create([FromBody] ConsigneeCreateDto dto) => _svc.CreateAsync(dto);

    [HttpPut("{id:int}")]
    public Task Update(int id, [FromBody] ConsigneeUpdateDto dto) => _svc.UpdateAsync(id, dto);

    [HttpPut("files/{fileId:int}")]
    public Task BindFile(int fileId, [FromBody] ConsigneeFileBindDto dto) => _svc.BindFileAsync(fileId, dto);

    [HttpDelete("{id:int}")]
    public Task Delete(int id) => _svc.DeleteAsync(id);
}
