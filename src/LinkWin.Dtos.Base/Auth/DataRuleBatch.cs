using LinkWin.Core.Dtos;

namespace LinkWin.Dtos.Base.Auth;

public sealed record DataRuleBatch(RuleSelection[] Resources, DataScope ScopeType, bool IsActived,
    string? Remark, List<DataTarget>? Targets);
