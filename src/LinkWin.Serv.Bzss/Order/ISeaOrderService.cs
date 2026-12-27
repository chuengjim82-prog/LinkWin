using LinkWin.Dtos.Bzss.Order;
using LinkWin.Service;

namespace LinkWin.Serv.Bzss.Order;

public interface ISeaOrderService : IService
{
    Task<object> BrokerCodes(int consigneeId, int custPortId, CancellationToken ct = default);
    Task<object> Options(CancellationToken ct = default);
    Task<object> Search(SeaSearch query, CancellationToken ct = default);
    Task<object> Detail(long id, CancellationToken ct = default);
    Task<long> Execute(SeaCommand command);
    Task<object> SaveAttachment(SeaOrderAttachment input);
    Task<long> SaveEditor(SeaEditor editor);
    Task<long> SubmitForReview(SeaEditor editor);
}
