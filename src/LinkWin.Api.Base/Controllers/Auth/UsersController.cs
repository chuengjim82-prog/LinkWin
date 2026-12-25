using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;
using LinkWin.Serv.Base.Auth;

namespace LinkWin.Api.Base.Controllers.Auth;

[ApiController]
[Route("api/auth/users")]
[Authorize(Policy = "AccountAdmin")]
public partial class UsersController : ControllerBase
{
    private readonly IUserService _svc;
    public UsersController(IUserService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<UserDto>> Page([FromQuery] UserQueryDto q) => _svc.PageAsync(q, HttpContext.RequestAborted);

    [HttpGet("{id:int}")]
    public Task<UserDto?> Get(int id) => _svc.GetAsync(id, HttpContext.RequestAborted);

    [HttpGet("app-options")]
    public Task<List<UserAppOptionDto>> AppOptions([FromQuery] int? userId)
        => _svc.AppOptionsAsync(userId, HttpContext.RequestAborted);

    [HttpPost]
    public Task<int> Create([FromBody] UserCreateDto dto) => _svc.CreateAsync(dto);

    [HttpPut("{id:int}")]
    public Task Update(int id, [FromBody] UserUpdateDto dto) => _svc.UpdateAsync(id, dto);

    [HttpDelete("{id:int}")]
    public Task Delete(int id) => _svc.DeleteAsync(id);
}
