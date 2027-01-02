namespace LinkWin.Dtos.Base.Msg;

public sealed record MessageSend(int? AppsId, string MsgCode, int MsgTypei, int Priorityi, string Title, string Content,
    int[]? UserIds = null, int[]? RoleIds = null, int[]? DeptIds = null, string? UniqueKey = null,
    string? BizTable = null, int? BizId = null, string? BizNo = null, string? RoutePath = null,
    DateTimeOffset? BeginAt = null, DateTimeOffset? ExpireAt = null, bool AllUsers = false);
