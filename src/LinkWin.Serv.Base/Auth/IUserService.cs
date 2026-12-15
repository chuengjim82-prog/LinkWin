using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.Serv.Base.Auth;

public partial interface IUserService : IService
{
    Task<List<UserAppOptionDto>> AppOptionsAsync(long? userId);
    Task<UserDto?> GetAsync(long id);
    Task<PagedResult<UserDto>> PageAsync(UserQueryDto q);
    Task<long> CreateAsync(UserCreateDto dto);
    Task UpdateAsync(long id, UserUpdateDto dto);
    Task DeleteAsync(long id);
}
