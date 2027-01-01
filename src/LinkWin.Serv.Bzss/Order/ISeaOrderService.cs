using LinkWin.Dtos.Bzss.Order;
using LinkWin.Service;

namespace LinkWin.Serv.Bzss.Order;

public interface ISeaOrderService : IService
{
    Task<object> BrokerCodes(int consigneeId, int custPortId, CancellationToken ct = default);
    Task<object> Options(CancellationToken ct = default);
    Task<object> Search(SeaSearch query, CancellationToken ct = default);
    Task<object> Detail(int id, CancellationToken ct = default);
    Task<List<int>> DueMasar(int size, CancellationToken ct);
    Task<string> QueryMasar(int id, string? version, Guid? run, CancellationToken ct);
    Task<object> MasarInbox(int? read);
    Task<int> Execute(SeaCommand command);
    Task<object> SaveAttachment(SeaOrderAttachment input);
    Task<int> SaveEditor(SeaEditor editor);
    Task<int> SubmitForReview(SeaEditor editor);
}
