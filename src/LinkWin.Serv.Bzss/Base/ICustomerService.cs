using LinkWin.Core.Dtos;
using LinkWin.Service;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Serv.Bzss.Base;

public partial interface ICustomerService : IService
{
    Task<CustomerDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<CustomerDto>> PageAsync(CustomerQueryDto q, CancellationToken ct = default);
    Task<int> CreateAsync(CustomerCreateDto dto);
    Task UpdateAsync(int id, CustomerUpdateDto dto);
    Task DeleteAsync(int id);
}
