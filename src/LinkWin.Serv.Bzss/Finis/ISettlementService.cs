using LinkWin.Dtos.Bzss.Finis;
using LinkWin.Service;

namespace LinkWin.Serv.Bzss.Finis;

public interface ISettlementService : IService
{
    Task<object> Execute(string side, string access, SettlementRequest input, CancellationToken ct);
}
