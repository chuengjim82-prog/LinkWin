using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Basc;

namespace LinkWin.Serv.Bzss.Basc;

public partial interface IParameterService : IService
{
    Task<ParameterDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<ParameterDto>> PageAsync(ParameterQueryDto q, CancellationToken ct = default);
    Task<int> CreateAsync(ParameterCreateDto dto);
    Task UpdateAsync(int id, ParameterUpdateDto dto);
    Task DeleteAsync(int id);
}
