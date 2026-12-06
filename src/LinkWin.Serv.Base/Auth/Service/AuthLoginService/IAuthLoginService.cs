using LinkWin.Serv.Base.Abstractions;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.Serv.Base.Auth;

public interface IAuthLoginService : IService
{
    Task<LoginResultDto> LoginAsync(LoginDto dto);
    Task ChangePasswordAsync(ChangePasswordDto dto);
}
