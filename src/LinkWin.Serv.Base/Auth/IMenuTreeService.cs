using LinkWin.Serv.Base.Abstractions;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.Serv.Base.Auth;

public interface IMenuTreeService : IService
{
    Task<List<MenuTreeDto>> GetMenuTreeAsync();
}
