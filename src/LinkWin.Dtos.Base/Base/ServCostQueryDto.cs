using LinkWin.Core.Dtos;

namespace LinkWin.Dtos.Base.Base;

public class ServCostQueryDto : PagedQuery
{
    public long? ServTypeId { get; set; }
}
