using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Base;

namespace LinkWin.Serv.Base.Base;

public partial interface ICompanyService : IService
{
    Task<CompanyDto?> GetAsync(long id);
    Task<PagedResult<CompanyDto>> PageAsync(CompanyQueryDto q);
    Task<long> CreateAsync(CompanyCreateDto dto);
    Task UpdateAsync(long id, CompanyUpdateDto dto);
    Task DeleteAsync(long id);
}
