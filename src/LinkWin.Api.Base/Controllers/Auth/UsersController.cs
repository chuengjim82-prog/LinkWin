using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;
using LinkWin.Serv.Base.Auth;

namespace LinkWin.Api.Base.Controllers.Auth;

[ApiController]
[Route("api/auth/users")]
[Authorize]
public partial class UsersController : ControllerBase
{
    private readonly IUserService _svc;
    public UsersController(IUserService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<UserDto>> Page([FromQuery] UserQueryDto q) => _svc.PageAsync(q, HttpContext.RequestAborted);

    [HttpGet("{id:long}")]
    public Task<UserDto?> Get(long id) => _svc.GetAsync(id, HttpContext.RequestAborted);

    [HttpGet("app-options")]
    public Task<List<UserAppOptionDto>> AppOptions([FromQuery] long? userId)
        => _svc.AppOptionsAsync(userId, HttpContext.RequestAborted);

    [HttpPost]
    public Task<long> Create([FromBody] UserCreateDto dto) => _svc.CreateAsync(dto);

    [HttpPut("{id:long}")]
    public Task Update(long id, [FromBody] UserUpdateDto dto) => _svc.UpdateAsync(id, dto);

    [HttpDelete("{id:long}")]
    public Task Delete(long id) => _svc.DeleteAsync(id);
}
