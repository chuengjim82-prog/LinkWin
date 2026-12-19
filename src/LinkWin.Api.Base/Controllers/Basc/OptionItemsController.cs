using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Basc;
using LinkWin.Serv.Base.Basc;

namespace LinkWin.Api.Base.Controllers.Basc;

[ApiController]
[Route("api/basc/option-items")]
[Authorize(Policy = "OptionAdmin")]
public partial class OptionItemsController : ControllerBase
{
    private readonly IOptionItemService _svc;
    public OptionItemsController(IOptionItemService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<OptionItemDto>> Page([FromQuery] OptionItemQueryDto q) => _svc.PageAsync(q, HttpContext.RequestAborted);

    [HttpGet("{id:int}")]
    public Task<OptionItemDto?> Get(int id) => _svc.GetAsync(id, HttpContext.RequestAborted);

    [HttpPost]
    public Task<int> Create([FromBody] OptionItemCreateDto dto) => _svc.CreateAsync(dto);

    [HttpPut("{id:int}")]
    public Task Update(int id, [FromBody] OptionItemUpdateDto dto) => _svc.UpdateAsync(id, dto);

    [HttpDelete("{id:int}")]
    public Task Delete(int id) => _svc.DeleteAsync(id);
}
