using LinkWin.Serv.Base.Abstractions;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Bass;

namespace LinkWin.Serv.Base.Bass;

public partial interface ICompanyService : IService
{
    Task<CompanyDto?> GetAsync(long id);
    Task<PagedResult<CompanyDto>> PageAsync(CompanyQueryDto q);
    Task<long> CreateAsync(CompanyCreateDto dto);
    Task UpdateAsync(long id, CompanyUpdateDto dto);
    Task DeleteAsync(long id);
}
