using LinkWin.Core.Dtos;
using LinkWin.Service;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Serv.Bzss.Base;

public partial interface IServ3NameService : IService
{
    Task<Serv3NameDto?> GetAsync(long id, CancellationToken ct = default);
    Task<PagedResult<Serv3NameDto>> PageAsync(Serv3NameQueryDto q, CancellationToken ct = default);
    Task<long> CreateAsync(Serv3NameCreateDto dto);
    Task UpdateAsync(long id, Serv3NameUpdateDto dto);
    Task DeleteAsync(long id);
}
