namespace LinkWin.Repo.Bzss.FinsXs;

/// <summary>已校验的销售报价查询条件。日期下界包含，上界不包含。</summary>
public sealed record BjInfoSearchFilter(
    string? Keyword,
    string[] BjCodes,
    string? BjName,
    int? CustomerId,
    int? ServKindId,
    int? ServTypeId,
    int? XsBjTplId,
    string? SettType,
    string? Currency,
    int? Statusi,
    DateTime? QuoDateFrom,
    DateTime? QuoDateBefore,
    DateTime? ValidFrom,
    DateTime? ValidBefore);
