using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Basc;

namespace LinkWin.Serv.Bzss.Basc;

public partial interface IOptionKindService : IService
{
    Task<OptionKindDto?> GetAsync(long id, CancellationToken ct = default);
    Task<PagedResult<OptionKindDto>> PageAsync(OptionKindQueryDto q, CancellationToken ct = default);
    Task<long> CreateAsync(OptionKindCreateDto dto);
    Task UpdateAsync(long id, OptionKindUpdateDto dto);
    /// <summary>软删除已清空的选项类别，不级联删除选项项。</summary>
    /// <exception cref="BusinessException">类型不存在、已删除或仍有关联的未删除选项项。</exception>
    Task DeleteAsync(long id);
}
