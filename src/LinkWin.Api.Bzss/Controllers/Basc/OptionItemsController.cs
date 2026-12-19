using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Basc;
using LinkWin.Serv.Bzss.Basc;

namespace LinkWin.Api.Bzss.Controllers.Basc;

[ApiController]
[Route("api/basc/option-items")]
[Authorize]
public partial class OptionItemsController : ControllerBase
{
    private readonly IOptionItemService _svc;
    public OptionItemsController(IOptionItemService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<OptionItemDto>> Page([FromQuery] OptionItemQueryDto q) => _svc.PageAsync(q, HttpContext.RequestAborted);

    [HttpGet("{id:long}")]
    public Task<OptionItemDto?> Get(long id) => _svc.GetAsync(id, HttpContext.RequestAborted);

    [HttpPost]
    public Task<long> Create([FromBody] OptionItemCreateDto dto) => _svc.CreateAsync(dto);

    [HttpPut("{id:long}")]
    public Task Update(long id, [FromBody] OptionItemUpdateDto dto) => _svc.UpdateAsync(id, dto);

    [HttpDelete("{id:long}")]
    public Task Delete(long id) => _svc.DeleteAsync(id);
}
