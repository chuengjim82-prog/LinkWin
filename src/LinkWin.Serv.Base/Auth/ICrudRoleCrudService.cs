using LinkWin.Serv.Base.Abstractions;
using LinkWin.Dtos.Base;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.Serv.Base.Auth;

public partial interface ICrudRoleCrudService : IService
{
    Task<CrudRoleCrudDto?> GetAsync(long id);
    Task<PagedResult<CrudRoleCrudDto>> PageAsync(CrudRoleCrudQueryDto q);
    Task<long> CreateAsync(CrudRoleCrudCreateDto dto);
    Task UpdateAsync(long id, CrudRoleCrudUpdateDto dto);
    Task DeleteAsync(long id);
}
