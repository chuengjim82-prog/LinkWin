using LinkWin.Core.Dtos;
using LinkWin.Service;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Serv.Bzss.Base;

public partial interface IServ2TypeService : IService
{
    Task<Serv2TypeDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<Serv2TypeDto>> PageAsync(Serv2TypeQueryDto q, CancellationToken ct = default);
    Task<int> CreateAsync(Serv2TypeCreateDto dto);
    Task UpdateAsync(int id, Serv2TypeUpdateDto dto);
    Task DeleteAsync(int id);
}
