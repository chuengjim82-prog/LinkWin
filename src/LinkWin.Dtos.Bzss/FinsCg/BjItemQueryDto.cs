using LinkWin.Core.Dtos;

namespace LinkWin.Dtos.Bzss.FinsCg;

public class BjItemQueryDto : PagedQuery
{
    /// <summary>按所属采购报价单筛选。未传时查询全部明细。</summary>
    public long? CgBjInfoId { get; set; }
}
