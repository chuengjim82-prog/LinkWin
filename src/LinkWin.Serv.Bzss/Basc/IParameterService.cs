using LinkWin.Serv.Base.Abstractions;
using LinkWin.Dtos.Base;
using LinkWin.Dtos.Bzss.Basc;

namespace LinkWin.Serv.Bzss.Basc;

public partial interface IParameterService : IService
{
    Task<ParameterDto?> GetAsync(long id);
    Task<PagedResult<ParameterDto>> PageAsync(ParameterQueryDto q);
    Task<long> CreateAsync(ParameterCreateDto dto);
    Task UpdateAsync(long id, ParameterUpdateDto dto);
    Task DeleteAsync(long id);
}
