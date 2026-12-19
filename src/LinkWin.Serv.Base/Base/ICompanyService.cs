using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Base;

namespace LinkWin.Serv.Base.Base;

public partial interface ICompanyService : IService
{
    Task<CompanyDto?> GetAsync(long id, CancellationToken ct = default);
    Task<PagedResult<CompanyDto>> PageAsync(CompanyQueryDto q, CancellationToken ct = default);
    Task<long> CreateAsync(CompanyCreateDto dto);
    Task UpdateAsync(long id, CompanyUpdateDto dto);
    Task DeleteAsync(long id);
}
