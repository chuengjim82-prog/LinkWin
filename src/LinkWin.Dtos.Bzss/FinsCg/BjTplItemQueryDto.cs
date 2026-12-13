using LinkWin.Core.Dtos;

namespace LinkWin.Dtos.Bzss.FinsCg;

public class BjTplItemQueryDto : PagedQuery
{
    /// <summary>按所属采购报价模板筛选。未传时查询全部明细。</summary>
    public long? CgBjTplId { get; set; }
}
