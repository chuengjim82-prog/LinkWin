using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Basc;

namespace LinkWin.Serv.Bzss.Basc;

public partial interface IParameterService : IService
{
    Task<ParameterDto?> GetAsync(long id, CancellationToken ct = default);
    Task<PagedResult<ParameterDto>> PageAsync(ParameterQueryDto q, CancellationToken ct = default);
    Task<long> CreateAsync(ParameterCreateDto dto);
    Task UpdateAsync(long id, ParameterUpdateDto dto);
    Task DeleteAsync(long id);
}
