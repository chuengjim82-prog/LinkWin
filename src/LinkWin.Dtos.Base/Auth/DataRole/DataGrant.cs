using LinkWin.Core.Dtos;

namespace LinkWin.Dtos.Base.Auth;

public sealed record DataGrant(int Id, int AuthUserId, DateTime? BegDate, DateTime? EndDate,
    int DataInfoId, DataScope ScopeType, bool IsActived, string? Remark, List<DataTarget>? Targets);
