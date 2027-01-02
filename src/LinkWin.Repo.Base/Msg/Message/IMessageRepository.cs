namespace LinkWin.Repo.Base.Msg;

public interface IMessageRepository : LinkWin.Repository.IRepository
{
    Task<List<Dictionary<string, object?>>> Inbox(int app, int uid, string filter, int page, int size, CancellationToken ct);
    Task<bool> Change(int app, int uid, string nic, int id, string action, CancellationToken ct);
    Task<List<Dictionary<string, object?>>> History(int? app, int? kind, int? priority, string keyword,
        string receiver, DateTime? start, DateTime? end, int skip, int size, CancellationToken ct);
    Task<List<Dictionary<string, object?>>> Receivers(int id, int skip, int size, CancellationToken ct);
    Task<List<Dictionary<string, object?>>> Choices(string kind, int app, string keyword, CancellationToken ct);
    Task<int> Send(string json, int uid, string nic, CancellationToken ct);
}
