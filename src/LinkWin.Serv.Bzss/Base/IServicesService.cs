using LinkWin.Core.Dtos;
using LinkWin.Service;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Serv.Bzss.Base;

public partial interface IServicesService : IService
{
    Task<ServicesDto?> GetAsync(long id, CancellationToken ct = default);
    Task<PagedResult<ServicesDto>> PageAsync(ServicesQueryDto q, CancellationToken ct = default);
    Task<List<OrderServicePartDto>> ExpandAsync(long servKindId, long servNameId, long? servTypeId, CancellationToken ct = default);
    Task<long> CreateAsync(ServicesWriteDto dto);
    Task AppendAsync(long servNameId, long[] servItemIds);
    Task UpdateAsync(long id, ServicesWriteDto dto);
    Task DeleteAsync(long id);
}
