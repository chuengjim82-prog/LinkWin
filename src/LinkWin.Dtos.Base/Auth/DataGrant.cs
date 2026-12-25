using LinkWin.Core.Dtos;

namespace LinkWin.Dtos.Base.Auth;

public sealed record DataGrant(int Id, int AuthUserId, DateTime? BegDate, DateTime? EndDate,
    int DataInfoId, DataScope ScopeType, bool IsActived, string? Remark, List<DataTarget>? Targets);

public sealed record DataTarget(int TargetDataId, bool IncludeChildren);

public sealed record RuleSelection(int DataInfoId, int ExpectedRuleId);
public sealed record DataRuleBatch(RuleSelection[] Resources, DataScope ScopeType, bool IsActived,
    string? Remark, List<DataTarget>? Targets);
