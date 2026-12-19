using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.Serv.Base.Auth;

public partial interface ICrudRoleCrudService : IService
{
    Task<CrudRoleCrudDto?> GetAsync(long id, CancellationToken ct = default);
    Task<PagedResult<CrudRoleCrudDto>> PageAsync(CrudRoleCrudQueryDto q, CancellationToken ct = default);
    Task<long> CreateAsync(CrudRoleCrudCreateDto dto);
    Task UpdateAsync(long id, CrudRoleCrudUpdateDto dto);
    Task DeleteAsync(long id);
}
