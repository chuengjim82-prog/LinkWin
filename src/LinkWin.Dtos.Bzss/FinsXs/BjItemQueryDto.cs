using LinkWin.Core.Dtos;

namespace LinkWin.Dtos.Bzss.FinsXs;

public class BjItemQueryDto : PagedQuery
{
    /// <summary>按所属销售报价单筛选。未传时查询全部明细。</summary>
    public long? XsBjInfoId { get; set; }
}
