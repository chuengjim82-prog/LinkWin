namespace LinkWin.Repo.Bzss.FinsCg;

/// <summary>已校验的采购报价查询条件。日期下界包含，上界不包含。</summary>
public sealed record BjInfoSearchFilter(
    string? Keyword,
    string[] BjCodes,
    string? BjName,
    int? SupplierId,
    int? ServKindId,
    int? ServTypeId,
    int? CgBjTplId,
    string? SettType,
    string? Currency,
    int? Statusi,
    DateTime? QuoDateFrom,
    DateTime? QuoDateBefore,
    DateTime? ValidFrom,
    DateTime? ValidBefore);
