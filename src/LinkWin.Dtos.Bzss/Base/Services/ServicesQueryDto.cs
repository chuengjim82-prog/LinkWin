using LinkWin.Core.Dtos;

namespace LinkWin.Dtos.Bzss.Base;

public class ServicesQueryDto : PagedQuery
{
    public int? ServItemId { get; set; }
    public int? ServNameId { get; set; }
}
