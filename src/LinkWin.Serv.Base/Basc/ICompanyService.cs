using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Basc;

namespace LinkWin.Serv.Base.Basc;

public partial interface ICompanyService : IService
{
    Task<CompanyDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<CompanyDto>> PageAsync(CompanyQueryDto q, CancellationToken ct = default);
    Task<int> CreateAsync(CompanyCreateDto dto);
    Task UpdateAsync(int id, CompanyUpdateDto dto);
    Task DeleteAsync(int id);
}
