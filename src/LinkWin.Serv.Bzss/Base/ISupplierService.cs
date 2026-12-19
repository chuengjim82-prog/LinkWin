using LinkWin.Core.Dtos;
using LinkWin.Service;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Serv.Bzss.Base;

public partial interface ISupplierService : IService
{
    Task<SupplierDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<SupplierDto>> PageAsync(SupplierQueryDto q, CancellationToken ct = default);
    Task<int> CreateAsync(SupplierCreateDto dto);
    Task UpdateAsync(int id, SupplierUpdateDto dto);
    Task DeleteAsync(int id);
}
