using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Basc;

namespace LinkWin.Serv.Base.Basc;

public partial interface IOptionItemService : IService
{
    Task<PagedResult<OptionItemDto>> LookupAsync(string appCode, string kindCode, PagedQuery query, CancellationToken ct);
    Task<OptionItemDto?> GetAsync(int id, CancellationToken ct = default);
    /// <summary>在指定类别内按关键字分页，未指定 KindId 时返回所有类别的匹配项。</summary>
    Task<PagedResult<OptionItemDto>> PageAsync(OptionItemQueryDto q, CancellationToken ct = default);
    /// <summary>在目标类别下创建选项项，返回记录主键。</summary>
    /// <exception cref="BusinessException">目标类别不存在或已删除。</exception>
    Task<int> CreateAsync(OptionItemCreateDto dto);
    /// <summary>更新选项项，允许通过 KindId 修改归属。</summary>
    /// <exception cref="BusinessException">选项项或目标类别不存在或已删除。</exception>
    Task UpdateAsync(int id, OptionItemUpdateDto dto);
    Task DeleteAsync(int id);
}
