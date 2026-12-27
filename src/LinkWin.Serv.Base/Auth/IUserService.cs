using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.Serv.Base.Auth;

public partial interface IUserService : IService
{
    Task<List<LinkWin.Dtos.Base.Auth.TimeZoneOptionDto>> TimeZonesAsync(CancellationToken ct);
    Task SetMyTimeZoneAsync(string? code, CancellationToken ct);
    Task SetMyAvatarAsync(int avatarId, CancellationToken ct);
    Task<List<UserAppOptionDto>> AppOptionsAsync(int? userId, CancellationToken ct = default);
    Task<UserDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<UserDto>> PageAsync(UserQueryDto q, CancellationToken ct = default);
    Task<int> CreateAsync(UserCreateDto dto);
    Task UpdateAsync(int id, UserUpdateDto dto);
    Task DeleteAsync(int id);
}
