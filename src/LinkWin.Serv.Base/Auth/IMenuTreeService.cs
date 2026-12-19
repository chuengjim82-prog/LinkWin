using LinkWin.Service;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.Serv.Base.Auth;

public interface IMenuTreeService : IService
{
    Task<List<MenuTreeDto>> GetMenuTreeAsync(string? appsCode, CancellationToken ct = default);
}
