using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Basc;

namespace LinkWin.Serv.Bzss.Basc;

public partial interface IOptionItemService : IService
{
    Task<OptionItemDto?> GetAsync(long id, CancellationToken ct = default);
    /// <summary>在指定类别内按关键字分页，未指定 KindId 时返回所有类别的匹配项。</summary>
    Task<PagedResult<OptionItemDto>> PageAsync(OptionItemQueryDto q, CancellationToken ct = default);
    /// <summary>在目标类别下创建选项项，返回记录主键。</summary>
    /// <exception cref="BusinessException">目标类别不存在或已删除。</exception>
    Task<long> CreateAsync(OptionItemCreateDto dto);
    /// <summary>更新选项项，允许通过 KindId 修改归属。</summary>
    /// <exception cref="BusinessException">选项项或目标类别不存在或已删除。</exception>
    Task UpdateAsync(long id, OptionItemUpdateDto dto);
    Task DeleteAsync(long id);
}
