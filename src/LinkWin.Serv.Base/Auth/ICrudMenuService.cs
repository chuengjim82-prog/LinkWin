using LinkWin.Serv.Base.Abstractions;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.Serv.Base.Auth;

public partial interface ICrudMenuService : IService
{
    Task<CrudMenuDto?> GetAsync(long id);
    Task<PagedResult<CrudMenuDto>> PageAsync(CrudMenuQueryDto q);
    Task<long> CreateAsync(CrudMenuCreateDto dto);
    Task UpdateAsync(long id, CrudMenuUpdateDto dto);
    Task DeleteAsync(long id);
}
