using LinkWin.Service;
using LinkWin.Ent.Base.Auth;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.Serv.Base.Auth;

public interface IAuthLoginService : IService
{
    Task<User> AuthenticateAsync(LoginDto dto);
    LoginResultDto Issue(User user, Guid sessionId, string appsCode, long appId, string appName);
    Task ChangePasswordAsync(ChangePasswordDto dto);
}
