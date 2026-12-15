using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using LinkWin.Serv.Base.Auth;
using LinkWin.Api.Base.Infrastructure;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.Api.Base.Controllers.Auth;

[ApiController]
[Route("api/auth")]
public class LoginController : ControllerBase
{
    private const string CookieName = "lw-refresh";
    private readonly IAuthLoginService _svc;
    private readonly SsoSessions _sessions;
    private readonly bool _secure;

    public LoginController(IAuthLoginService svc, SsoSessions sessions, IWebHostEnvironment env, IConfiguration config)
    {
        _svc = svc;
        _sessions = sessions;
        _secure = config.GetValue<bool?>("Sso:SecureCookie") ?? !env.IsDevelopment();
    }

    private RefreshCookie? Current => SsoSessions.Parse(Request.Cookies[CookieName]);
    private CookieOptions Options(DateTimeOffset? expiry = null) => new()
    {
        HttpOnly = true, Secure = _secure || Request.IsHttps,
        SameSite = SameSiteMode.Lax, Path = "/base/api/auth", Expires = expiry
    };

    private void Identify(LinkWin.Ent.Base.Auth.User user, Guid session, AppGrant app)
    {
        HttpContext.Items["log.uid"]=user.Id;
        HttpContext.Items["log.nick"]=user.NickName;
        HttpContext.Items["log.account"]=user.UserName;
        HttpContext.Items["log.sid"]=session;
        HttpContext.Items["log.appName"]=app.AppsName;
        HttpContext.Items["log.appId"]=app.Id;
    }

    private string ClientApp()
    {
        Response.Headers.CacheControl = "no-store";
        var code = Request.Headers["X-LinkWin-App"].ToString();
        if (code is not ("BASE" or "BZSS")) throw new BusinessException("缺少应用标识",403);
        return code;
    }

    [HttpPost("login"), AllowAnonymous, EnableRateLimiting("login")]
    public async Task<LoginResultDto> Login([FromBody] LoginDto dto)
    {
        var code = ClientApp();
        HttpContext.Items["log.account"] = dto.UserName?.Trim();
        var user = await _svc.AuthenticateAsync(dto);
        HttpContext.Items["log.uid"] = user.Id;
        var grant = SsoSessions.Require(await _sessions.Grants(user.Id),code);
        var id = Guid.NewGuid();
        Identify(user,id,grant);
        var result = _svc.Issue(user,id,code,grant.Id,grant.AppsName);
        var value = await _sessions.Create(user.Id,id,Current);
        Response.Cookies.Append(CookieName,value,Options(DateTimeOffset.UtcNow.AddDays(7)));
        return result;
    }

    [HttpPost("refresh"), AllowAnonymous]
    public async Task<LoginResultDto> Refresh()
    {
        var code = ClientApp();
        var cookie = Current ?? throw new BusinessException("请先登录",401);
        var (user,value,expiry,grant) = await _sessions.Refresh(cookie,code);
        if (value != null) Response.Cookies.Append(CookieName,value,Options(expiry));
        Identify(user,cookie.Id,grant);
        return _svc.Issue(user,cookie.Id,code,grant.Id,grant.AppsName);
    }

    [HttpPost("logout"), AllowAnonymous]
    public async Task Logout()
    {
        ClientApp();
        HttpContext.Items["log.sid"] = Current?.Id;
        await _sessions.Revoke(Current);
        Response.Cookies.Delete(CookieName,Options());
    }

    [HttpGet("me"), Authorize]
    public object Me() => new { userId=User.FindFirst("sub")!.Value, nickName=User.Identity!.Name,
        appsCode=User.FindFirst("app")!.Value };

    [HttpGet("apps"), Authorize]
    public List<AppGrant> Apps() => (List<AppGrant>)HttpContext.Items["grants"]!;

    [HttpPost("change-password"), Authorize]
    public async Task ChangePassword([FromBody] ChangePasswordDto dto)
    {
        await _svc.ChangePasswordAsync(dto);
        await _sessions.Revoke(null,long.Parse(User.FindFirst("sub")!.Value));
        Response.Cookies.Delete(CookieName,Options());
    }
}
