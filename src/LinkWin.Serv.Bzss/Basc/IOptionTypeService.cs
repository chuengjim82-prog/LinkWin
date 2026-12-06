using LinkWin.Serv.Base.Abstractions;
using LinkWin.Dtos.Base;
using LinkWin.Dtos.Bzss.Basc;

namespace LinkWin.Serv.Bzss.Basc;

public partial interface IOptionTypeService : IService
{
    Task<OptionTypeDto?> GetAsync(long id);
    Task<PagedResult<OptionTypeDto>> PageAsync(OptionTypeQueryDto q);
    Task<long> CreateAsync(OptionTypeCreateDto dto);
    Task UpdateAsync(long id, OptionTypeUpdateDto dto);
    Task DeleteAsync(long id);
}
