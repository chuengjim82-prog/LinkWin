using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Basc;

namespace LinkWin.Serv.Bzss.Basc;

public partial interface IOptionTypeService : IService
{
    Task<OptionTypeDto?> GetAsync(long id);
    Task<PagedResult<OptionTypeDto>> PageAsync(OptionTypeQueryDto q);
    Task<long> CreateAsync(OptionTypeCreateDto dto);
    Task UpdateAsync(long id, OptionTypeUpdateDto dto);
    /// <summary>软删除已清空的选项类型，不级联删除选项项。</summary>
    /// <exception cref="BusinessException">类型不存在、已删除或仍有关联的未删除选项项。</exception>
    Task DeleteAsync(long id);
}
