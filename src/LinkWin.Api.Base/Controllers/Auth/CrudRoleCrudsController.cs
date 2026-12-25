using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;
using LinkWin.Serv.Base.Auth;

namespace LinkWin.Api.Base.Controllers.Auth;

[ApiController]
[Route("api/auth/crud-role-cruds")]
[Authorize(Policy = "AccountAdmin")]
public partial class CrudRoleCrudsController : ControllerBase
{
    private readonly ICrudRoleCrudService _svc;
    public CrudRoleCrudsController(ICrudRoleCrudService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<CrudRoleCrudDto>> Page([FromQuery] CrudRoleCrudQueryDto q) => _svc.PageAsync(q, HttpContext.RequestAborted);

    [HttpGet("{id:int}")]
    public Task<CrudRoleCrudDto?> Get(int id) => _svc.GetAsync(id, HttpContext.RequestAborted);

    [HttpPost]
    public Task<int> Create([FromBody] CrudRoleCrudCreateDto dto) => _svc.CreateAsync(dto);

    [HttpPut("{id:int}")]
    public Task Update(int id, [FromBody] CrudRoleCrudUpdateDto dto) => _svc.UpdateAsync(id, dto);

    [HttpDelete("{id:int}")]
    public Task Delete(int id) => _svc.DeleteAsync(id);
}
