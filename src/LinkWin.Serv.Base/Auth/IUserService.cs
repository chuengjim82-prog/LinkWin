using LinkWin.Serv.Base.Abstractions;
using LinkWin.Dtos.Base;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.Serv.Base.Auth;

public partial interface IUserService : IService
{
    Task<UserDto?> GetAsync(long id);
    Task<PagedResult<UserDto>> PageAsync(UserQueryDto q);
    Task<long> CreateAsync(UserCreateDto dto);
    Task UpdateAsync(long id, UserUpdateDto dto);
    Task DeleteAsync(long id);
}
