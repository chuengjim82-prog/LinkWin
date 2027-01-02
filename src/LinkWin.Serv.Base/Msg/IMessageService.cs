using LinkWin.Dtos.Base.Msg;
using LinkWin.Service;

namespace LinkWin.Serv.Base.Msg;

public interface IMessageService : IService
{
    Task<object> Inbox(int app, string filter, int page, int size, CancellationToken ct);
    Task<bool> Change(int app, int id, string action, CancellationToken ct);
    Task<int> Send(MessageSend input, CancellationToken ct);
}
