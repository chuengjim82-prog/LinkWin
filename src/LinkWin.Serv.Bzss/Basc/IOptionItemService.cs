using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Basc;

namespace LinkWin.Serv.Bzss.Basc;

public partial interface IOptionItemService : IService
{
    Task<OptionItemDto?> GetAsync(long id);
    /// <summary>在指定类型内按关键字分页，未指定 TypeId 时返回所有类型的匹配项。</summary>
    Task<PagedResult<OptionItemDto>> PageAsync(OptionItemQueryDto q);
    /// <summary>在目标类型下创建选项项，返回记录主键。</summary>
    /// <exception cref="BusinessException">目标类型不存在或已删除。</exception>
    Task<long> CreateAsync(OptionItemCreateDto dto);
    /// <summary>更新选项项，允许通过 TypeId 修改归属。</summary>
    /// <exception cref="BusinessException">选项项或目标类型不存在或已删除。</exception>
    Task UpdateAsync(long id, OptionItemUpdateDto dto);
    Task DeleteAsync(long id);
}
