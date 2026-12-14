using LinkWin.Core.Dtos;

namespace LinkWin.Dtos.Bzss.Base;

public class ServCostQueryDto : PagedQuery
{
    public long? ServTypeId { get; set; }
}
