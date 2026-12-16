using LinkWin.Core.Dtos;
using LinkWin.Service;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Serv.Bzss.Base;

public partial interface IServ4ItemAttnService : IService
{
    Task<Serv4ItemAttnDto?> GetAsync(long id);
    Task<PagedResult<Serv4ItemAttnDto>> PageAsync(Serv4ItemAttnQueryDto q);
    Task<long> CreateAsync(Serv4ItemAttnCreateDto dto);
    Task UpdateAsync(long id, Serv4ItemAttnUpdateDto dto);
    Task DeleteAsync(long id);
}
