using LinkWin.Core.Dtos;

namespace LinkWin.Dtos.Bzss.Base;

public class ServicesQueryDto : PagedQuery
{
    public long? ServItemId { get; set; }
    public long? ServNameId { get; set; }
}
