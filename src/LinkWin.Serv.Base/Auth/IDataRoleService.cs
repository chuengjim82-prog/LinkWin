using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.Serv.Base.Auth;

public partial interface IDataRoleService : IService
{
    Task<DataRoleDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<DataRoleDto>> PageAsync(DataRoleQueryDto q, CancellationToken ct = default);
    Task<int> CreateAsync(DataRoleCreateDto dto);
    Task UpdateAsync(int id, DataRoleUpdateDto dto);
    Task DeleteAsync(int id);
}
