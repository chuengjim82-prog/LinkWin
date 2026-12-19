using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Basc;

namespace LinkWin.Serv.Base.Basc;

public partial interface IParameterService : IService
{
    Task<ParameterValueDto?> ResolveAsync(string appCode, string paramCode, CancellationToken ct);
    Task<ParameterDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<ParameterDto>> PageAsync(ParameterQueryDto q, CancellationToken ct = default);
    Task<int> CreateAsync(ParameterCreateDto dto);
    Task UpdateAsync(int id, ParameterUpdateDto dto);
    Task DeleteAsync(int id);
}
