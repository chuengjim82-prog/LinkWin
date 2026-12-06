using LinkWin.Serv.Base.Abstractions;
using LinkWin.Dtos.Base;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.Serv.Base.Auth;

public partial interface ICrudInfoService : IService
{
    Task<CrudInfoDto?> GetAsync(long id);
    Task<PagedResult<CrudInfoDto>> PageAsync(CrudInfoQueryDto q);
    Task<long> CreateAsync(CrudInfoCreateDto dto);
    Task UpdateAsync(long id, CrudInfoUpdateDto dto);
    Task DeleteAsync(long id);
}
