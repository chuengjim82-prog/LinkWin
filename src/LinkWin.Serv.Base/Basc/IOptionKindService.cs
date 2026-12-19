using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Basc;

namespace LinkWin.Serv.Base.Basc;

public partial interface IOptionKindService : IService
{
    Task<OptionKindDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<OptionKindDto>> PageAsync(OptionKindQueryDto q, CancellationToken ct = default);
    Task<int> CreateAsync(OptionKindCreateDto dto);
    Task UpdateAsync(int id, OptionKindUpdateDto dto);
    /// <summary>软删除已清空的选项类别，不级联删除选项项。</summary>
    /// <exception cref="BusinessException">类型不存在、已删除或仍有关联的未删除选项项。</exception>
    Task DeleteAsync(int id);
}
