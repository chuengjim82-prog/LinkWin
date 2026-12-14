using LinkWin.Core.Dtos;
using LinkWin.Service;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Serv.Bzss.Base;

public partial interface ISupplierService : IService
{
    Task<SupplierDto?> GetAsync(long id);
    Task<PagedResult<SupplierDto>> PageAsync(SupplierQueryDto q);
    Task<long> CreateAsync(SupplierCreateDto dto);
    Task UpdateAsync(long id, SupplierUpdateDto dto);
    Task DeleteAsync(long id);
}
