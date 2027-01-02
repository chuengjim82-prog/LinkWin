using LinkWin.Dtos.Fmis.Bzss;
using LinkWin.Ent.Fmis.Bzss;
using LinkWin.Repository;

namespace LinkWin.Repo.Fmis.Bzss;

public interface IAccountFundRepository : IRepository
{
    Task<AccountFund?> GetAsync(int id, CancellationToken ct);
    Task<(long Total, List<AccountFund> Items)> PageAsync(AccountFundQueryDto query, CancellationToken ct);
    Task<List<AccountFundChoiceDto>> ChoicesAsync(CancellationToken ct);
    Task<int> InsertAsync(AccountFund row);
    Task UpdateAsync(int id, byte[] rowVer, Action<AccountFund> apply);
    Task<int> DeleteAsync(int id, string rowVer);
}
