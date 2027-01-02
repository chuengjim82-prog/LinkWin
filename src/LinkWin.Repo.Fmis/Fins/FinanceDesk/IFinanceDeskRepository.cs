using LinkWin.Dtos.Fmis.Common;
using LinkWin.Repository;

namespace LinkWin.Repo.Fmis.Fins;

public interface IFinanceDeskRepository : IRepository
{
    Task<int> FollowUpAsync(FollowUpCommand command);
    Task<object> PageAsync(string page, DeskQuery query, CancellationToken ct);
    Task<object> ChoicesAsync(string page, CancellationToken ct);
    Task<int> ExecuteAsync(string action, DeskCommand command);
}
