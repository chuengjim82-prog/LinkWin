using LinkWin.Service;
using LinkWin.Dtos.Base.Base;

namespace LinkWin.Serv.Base.Base;

public partial interface ICustomerService : IService
{
    Task<CustomerDto?> GetAsync(long id);
    Task<PagedResult<CustomerDto>> PageAsync(CustomerQueryDto q);
    Task<long> CreateAsync(CustomerCreateDto dto);
    Task UpdateAsync(long id, CustomerUpdateDto dto);
    Task DeleteAsync(long id);
}
