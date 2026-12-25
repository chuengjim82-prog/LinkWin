using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;
using LinkWin.Serv.Base.Auth;

namespace LinkWin.Api.Base.Controllers.Auth;

[ApiController]
[Route("api/auth/crud-items")]
[Authorize(Policy = "AccountAdmin")]
public partial class CrudItemsController : ControllerBase
{
    private readonly ICrudItemService _svc;
    public CrudItemsController(ICrudItemService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<CrudItemDto>> Page([FromQuery] CrudItemQueryDto q) => _svc.PageAsync(q, HttpContext.RequestAborted);

    [HttpGet("{id:int}")]
    public Task<CrudItemDto?> Get(int id) => _svc.GetAsync(id, HttpContext.RequestAborted);

    [HttpPost]
    public Task<int> Create([FromBody] CrudItemCreateDto dto) => _svc.CreateAsync(dto);

    [HttpPut("{id:int}")]
    public Task Update(int id, [FromBody] CrudItemUpdateDto dto) => _svc.UpdateAsync(id, dto);

    [HttpDelete("{id:int}")]
    public Task Delete(int id) => _svc.DeleteAsync(id);
}
