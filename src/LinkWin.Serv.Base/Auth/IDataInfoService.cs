using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.Serv.Base.Auth;

public partial interface IDataInfoService : IService
{
    Task<DataInfoDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<DataInfoDto>> PageAsync(DataInfoQueryDto q, CancellationToken ct = default);
    Task<int> CreateAsync(DataInfoCreateDto dto);
    Task UpdateAsync(int id, DataInfoUpdateDto dto);
    Task DeleteAsync(int id);
}
