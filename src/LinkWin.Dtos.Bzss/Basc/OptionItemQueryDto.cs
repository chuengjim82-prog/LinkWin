using LinkWin.Core.Dtos;

namespace LinkWin.Dtos.Bzss.Basc;

public class OptionItemQueryDto : PagedQuery
{
    /// <summary>按所属选项类型筛选。未传时保留原有跨类型分页查询。</summary>
    public long? TypeId { get; set; }
}
