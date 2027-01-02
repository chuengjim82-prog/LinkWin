using LinkWin.Dtos.Fmis.Common;
using LinkWin.Service;

namespace LinkWin.Serv.Fmis.Fins;

public interface IFinanceDeskService : IService
{
    Task<int> FollowUpAsync(FollowUpCommand command);
    Task<object> PageAsync(string page, DeskQuery query, CancellationToken ct);
    Task<object> ChoicesAsync(string page, CancellationToken ct);
    Task<int> ExecuteAsync(string action, DeskCommand command);
}
