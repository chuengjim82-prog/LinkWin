using System.Text.Json;
using System.Text.RegularExpressions;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Msg;
using LinkWin.Repo.Base.Msg;
using LinkWin.Repository;

namespace LinkWin.Serv.Base.Msg;

public sealed class MessageService(IMessageRepository db, ICurrentUser user) : IMessageService
{
    public async Task<object> Inbox(int app, string filter, int page, int size, CancellationToken ct)
    {
        if (filter is not ("all" or "unread" or "todo" or "alert" or "count") ||
            page is < 1 or > 1000000 || size is < 1 or > 100)
            throw new BusinessException("请核对消息筛选条件");
        var rows = await db.Inbox(app, user.UserId, filter, page, size, ct);
        if (filter == "count") return rows[0]["unread"]!;
        var total = rows.FirstOrDefault()?["total"] ?? 0;
        foreach (var row in rows) row.Remove("total");
        return new { rows, total };
    }

    public Task<bool> Change(int app, int id, string action, CancellationToken ct) =>
        db.Change(app, user.UserId, user.UserNic, id, action, ct);

    public async Task<int> Send(MessageSend input, CancellationToken ct)
    {
        if (input.AllUsers && (input.UserIds?.Length > 0 || input.DeptIds?.Length > 0 || input.RoleIds?.Length > 0))
            throw new BusinessException("全员发送时不能同时指定其他接收人");
        if (input.AppsId is null or < 0 || input.Priorityi is < 1 or > 3 || input.MsgTypei is < 1 or > 5 ||
            string.IsNullOrWhiteSpace(input.Title) || input.Title.Length > 200 ||
            string.IsNullOrWhiteSpace(input.Content) || input.Content.Length > 2000 ||
            !Regex.IsMatch(input.MsgCode ?? "", @"\A[A-Za-z][A-Za-z0-9._-]{0,99}\z") ||
            input.MsgCode!.StartsWith("Order.Masar.", StringComparison.OrdinalIgnoreCase) ||
            input.UniqueKey != null && !Regex.IsMatch(input.UniqueKey, @"\A[!-~]{1,200}\z") ||
            input.BizTable != null && !Regex.IsMatch(input.BizTable, @"\A[A-Za-z0-9_]{1,100}\z") ||
            input.BizId <= 0 || input.BizNo?.Length > 100 ||
            input.ExpireAt <= (input.BeginAt ?? DateTimeOffset.UtcNow) || input.ExpireAt <= DateTimeOffset.UtcNow ||
            input.RoutePath != null && (input.AppsId == 0 || input.RoutePath.Length > 500 ||
                !Regex.IsMatch(input.RoutePath, @"\A/[a-zA-Z0-9_-]+(/[a-zA-Z0-9_-]+)*(\?[a-zA-Z0-9_=&-]+)?\z")))
            throw new BusinessException("请核对消息内容、所属应用和有效期");
        var id = await db.Send(JsonSerializer.Serialize(input with
        {
            BeginAt = input.BeginAt?.ToUniversalTime(), ExpireAt = input.ExpireAt?.ToUniversalTime()
        }), user.UserId, user.UserNic, ct);
        return id > 0 ? id : throw new BusinessException("没有符合条件的接收人");
    }
}
