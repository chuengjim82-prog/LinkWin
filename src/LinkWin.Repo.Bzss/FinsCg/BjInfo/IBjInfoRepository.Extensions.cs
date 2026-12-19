using LinkWin.Ent.Bzss.FinsCg;

namespace LinkWin.Repo.Bzss.FinsCg;

public partial interface IBjInfoRepository
{
    Task<(long total, List<BjInfo> items)> SearchAsync(int page, int size, BjInfoSearchFilter filter, CancellationToken ct = default);
}

/// <summary>已校验的采购报价查询条件。日期下界包含，上界不包含。</summary>
public sealed record BjInfoSearchFilter(
    string? Keyword,
    string[] BjCodes,
    string? BjName,
    long? SupplierId,
    long? ServKindId,
    long? ServTypeId,
    long? CgBjTplId,
    string? SettType,
    string? Currency,
    int? Statusi,
    DateTime? QuoDateFrom,
    DateTime? QuoDateBefore,
    DateTime? ValidFrom,
    DateTime? ValidBefore);
