using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Serv.Bzss.Base;

public partial interface ICustPortService : IService
{
    Task<CustPortDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<CustPortDto>> PageAsync(CustPortQueryDto q, CancellationToken ct = default);
    Task<int> CreateAsync(CustPortCreateDto dto);
    Task UpdateAsync(int id, CustPortUpdateDto dto);
    Task DeleteAsync(int id);
}
