using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Basc;

namespace LinkWin.Serv.Base.Basc;

public partial interface ICodexService : IService
{
    Task<CodexDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<CodexDto>> PageAsync(CodexQueryDto q, CancellationToken ct = default);
    Task<int> CreateAsync(CodexCreateDto dto);
    Task UpdateAsync(int id, CodexUpdateDto dto);
    Task DeleteAsync(int id);
}
