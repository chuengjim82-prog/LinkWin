using LinkWin.Core.Dtos;
using LinkWin.Service;
using LinkWin.Dtos.Bzss.Base;

namespace LinkWin.Serv.Bzss.Base;

public partial interface IServicesService : IService
{
    Task<ServicesDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<ServicesDto>> PageAsync(ServicesQueryDto q, CancellationToken ct = default);
    Task<List<OrderServicePartDto>> ExpandAsync(int servKindId, int servNameId, int? servTypeId, CancellationToken ct = default);
    Task<int> CreateAsync(ServicesWriteDto dto);
    Task AppendAsync(int servNameId, int[] servItemIds);
    Task UpdateAsync(int id, ServicesWriteDto dto);
    Task DeleteAsync(int id);
}
