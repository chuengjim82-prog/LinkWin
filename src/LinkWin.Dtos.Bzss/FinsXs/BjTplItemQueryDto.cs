using LinkWin.Core.Dtos;

namespace LinkWin.Dtos.Bzss.FinsXs;

public class BjTplItemQueryDto : PagedQuery
{
    /// <summary>按所属销售报价模板筛选。未传时查询全部明细。</summary>
    public long? XsBjTplId { get; set; }
}
