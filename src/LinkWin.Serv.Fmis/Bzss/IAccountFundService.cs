using LinkWin.Service;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Fmis.Bzss;

namespace LinkWin.Serv.Fmis.Bzss;

public partial interface IAccountFundService : IService
{
    Task<AccountFundDto?> GetAsync(int id, CancellationToken ct = default);
    Task<PagedResult<AccountFundDto>> PageAsync(AccountFundQueryDto q, CancellationToken ct = default);
    Task<List<AccountFundChoiceDto>> ChoicesAsync(CancellationToken ct);
    Task<int> CreateAsync(AccountFundCreateDto dto);
    Task UpdateAsync(int id, AccountFundUpdateDto dto);
    Task DeleteAsync(int id, string rowVer);
}
