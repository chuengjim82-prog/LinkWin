using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Serv.Bzss.Base;

namespace LinkWin.Api.Bzss.Controllers.Base;

[ApiController]
[Route("api/base/consignee-no")]
[Authorize]
public class ConsigneeNoController : ControllerBase
{
    private readonly IConsigneeNoService _svc;
    public ConsigneeNoController(IConsigneeNoService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<ConsigneeNoDto>> Page([FromQuery] ConsigneeNoQueryDto q) => _svc.PageAsync(q, HttpContext.RequestAborted);

    [HttpGet("{id:int}")]
    public Task<ConsigneeNoDto?> Get(int id) => _svc.GetAsync(id, HttpContext.RequestAborted);

    [HttpPost]
    public Task<int> Create([FromBody] ConsigneeNoCreateDto dto) => _svc.CreateAsync(dto);

    [HttpPut("{id:int}")]
    public Task Update(int id, [FromBody] ConsigneeNoUpdateDto dto) => _svc.UpdateAsync(id, dto);

    [HttpPut("{id:int}/file")]
    public Task BindFile(int id, [FromBody] ConsigneeFileBindDto dto) => _svc.BindFileAsync(id, dto);

    [HttpDelete("{id:int}")]
    public Task Delete(int id) => _svc.DeleteAsync(id);
}
