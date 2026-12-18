using LinkWin.Core.Dtos;

namespace LinkWin.Dtos.Bzss.FinsXs;

/// <summary>销售报价组合查询。分页及关键字沿用原列表，日期为 yyyy-MM-dd，可只传一端。</summary>
public sealed class BjInfoSearchDto : PagedQuery
{
    /// <summary>单号精确匹配其中任一项。去除首尾空白后按原字符串去重，最多 500 个。</summary>
    public string[]? BjCodes { get; set; }

    /// <summary>报价名称按包含匹配，其余标识和代码按原值精确匹配。</summary>
    public string? BjName { get; set; }
    public long? CustomerId { get; set; }
    public long? ServKindId { get; set; }
    public long? ServTypeId { get; set; }
    public long? XsBjTplId { get; set; }
    public string? SettType { get; set; }
    public string? Currency { get; set; }

    /// <summary>状态编号，如 1 草稿、2 待审核。省略时查询所有状态。</summary>
    public int? Statusi { get; set; }

    /// <summary>报价日期范围，含起止日。</summary>
    public string? QuoDateFrom { get; set; }
    public string? QuoDateTo { get; set; }

    /// <summary>与报价有效期有交集的日期范围，含起止日。</summary>
    public string? ValidFrom { get; set; }
    public string? ValidTo { get; set; }
}
