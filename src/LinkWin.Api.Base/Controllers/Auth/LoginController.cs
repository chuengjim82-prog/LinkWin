using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using LinkWin.Serv.Base.Auth;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.Api.Base.Controllers.Auth;

[ApiController]
[Route("api/auth")]
public class LoginController : ControllerBase
{
    private readonly IAuthLoginService _svc;
    public LoginController(IAuthLoginService svc) => _svc = svc;

    [HttpPost("login"), AllowAnonymous, EnableRateLimiting("login")]
    public Task<LoginResultDto> Login([FromBody] LoginDto dto) => _svc.LoginAsync(dto);

    [HttpPost("change-password"), Authorize]
    public Task ChangePassword([FromBody] ChangePasswordDto dto) => _svc.ChangePasswordAsync(dto);
}
