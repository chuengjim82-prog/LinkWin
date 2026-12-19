using LinkWin.Core.Dtos;
using LinkWin.Service;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Serv.Bzss.Base;

public partial interface IServ1KindService : IService
{
    Task<Serv1KindDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<Serv1KindDto>> PageAsync(Serv1KindQueryDto q, CancellationToken ct = default);
    Task<int> CreateAsync(Serv1KindCreateDto dto);
    Task UpdateAsync(int id, Serv1KindUpdateDto dto);
    Task DeleteAsync(int id);
}
