using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;
using LinkWin.Repo.Base.Auth;
using LinkWin.Service;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.Serv.Base.Auth;

/// <summary>登录：校验用户名/密码、签发 JWT（仅身份，不含权限）、修改密码</summary>
public class AuthLoginService : IAuthLoginService
{
    private readonly IUserRepository _userRepo;
    private readonly IConfiguration _cfg;
    private readonly ICurrentUser _current;

    public AuthLoginService(IUserRepository userRepo, IConfiguration cfg, ICurrentUser current)
    {
        _userRepo = userRepo;
        _cfg = cfg;
        _current = current;
    }

    public async Task<User> AuthenticateAsync(LoginDto dto)
    {
        var account = dto.UserName.Trim();
        var user = await ResolveUserByAccountAsync(account)
            ?? throw new BusinessException("用户名或密码错误");
        if (!user.IsActived) throw new BusinessException("账号已停用");
        if (!PasswordHelper.Verify(dto.Password, user.PwdSalt, user.Password))
            throw new BusinessException("用户名或密码错误");

        return user;
    }

    public LoginResultDto Issue(User user, Guid sessionId, string appsCode, long appId, string appName)
    {
        var minutes = Math.Clamp(_cfg.GetValue<int?>("Jwt:AccessTokenMinutes") ?? 15, 3, 60);
        var token = IssueJwt(user.Id, user.NickName, TimeSpan.FromMinutes(minutes), sessionId, appsCode, user.UserName, appId, appName);
        return new LoginResultDto
        {
            Token = token,
            ExpiresIn = minutes * 60,
            UserName = user.UserName,
            NickName = user.NickName
        };
    }

    async Task<User?> ResolveUserByAccountAsync(string account)
    {
        if (string.IsNullOrWhiteSpace(account)) return null;
        var byUserName = await _userRepo.FindByUserNameAsync(account);
        if (byUserName != null) return byUserName;
        return await _userRepo.FindByEmailAsync(account);
    }

    public async Task ChangePasswordAsync(ChangePasswordDto dto)
    {
        if (!_current.IsAuthenticated || _current.UserId <= 0)
            throw new BusinessException("未登录", ApiCodes.Unauthorized);
        var user = await _userRepo.GetAsync(_current.UserId)
            ?? throw new BusinessException("用户不存在", ApiCodes.NotFound);
        var before = AuditChanges.CaptureBefore(user);
        if (!PasswordHelper.Verify(dto.OldPassword, user.PwdSalt, user.Password))
            throw new BusinessException("原密码错误", ApiCodes.BadRequest);
        if (dto.OldPassword == dto.NewPassword)
            throw new BusinessException("新密码不能与原密码相同", ApiCodes.BadRequest);
        var (hash, salt) = PasswordHelper.Hash(dto.NewPassword);
        user.Password = hash;
        user.PwdSalt = salt;
        await _userRepo.UpdateAsync(user, before);
    }

    string IssueJwt(long userId, string nic, TimeSpan ttl, Guid sessionId, string appsCode, string account, long appId, string appName)
    {
        var secret = _cfg["Jwt:SecretKey"];
        if (string.IsNullOrWhiteSpace(secret))
            throw new InvalidOperationException("Jwt:SecretKey 未配置");
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secret));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
        var claims = new List<Claim>
        {
            new("sid", sessionId.ToString("N")),
            new("app", appsCode),
            new("account", account),
            new("app_id", appId.ToString()),
            new("app_name", appName),
            new("sub", userId.ToString()),
            new("nic", nic ?? "")
        };
        var jwt = new JwtSecurityToken(
            issuer: _cfg["Jwt:Issuer"],
            audience: _cfg["Jwt:Audience"],
            claims: claims,
            expires: DateTime.UtcNow.Add(ttl),
            signingCredentials: creds);
        return new JwtSecurityTokenHandler().WriteToken(jwt);
    }
}
