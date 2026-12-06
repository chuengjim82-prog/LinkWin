using LinkWin.Serv.Base.Abstractions;
using LinkWin.Dtos.Base;
using LinkWin.Dtos.Bzss.Basc;

namespace LinkWin.Serv.Bzss.Basc;

public partial interface IOptionItemService : IService
{
    Task<OptionItemDto?> GetAsync(long id);
    Task<PagedResult<OptionItemDto>> PageAsync(OptionItemQueryDto q);
    Task<long> CreateAsync(OptionItemCreateDto dto);
    Task UpdateAsync(long id, OptionItemUpdateDto dto);
    Task DeleteAsync(long id);
}
