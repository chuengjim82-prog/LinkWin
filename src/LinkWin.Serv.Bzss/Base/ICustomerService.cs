using LinkWin.Core.Dtos;
using LinkWin.Service;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Serv.Bzss.Base;

public partial interface ICustomerService : IService
{
    Task<CustomerDto?> GetAsync(long id, CancellationToken ct = default);
    Task<PagedResult<CustomerDto>> PageAsync(CustomerQueryDto q, CancellationToken ct = default);
    Task<long> CreateAsync(CustomerCreateDto dto);
    Task UpdateAsync(long id, CustomerUpdateDto dto);
    Task DeleteAsync(long id);
}
