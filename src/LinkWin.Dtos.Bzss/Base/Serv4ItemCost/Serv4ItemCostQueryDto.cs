using LinkWin.Core.Dtos;

namespace LinkWin.Dtos.Bzss.Base;

public class Serv4ItemCostQueryDto : PagedQuery
{
    public int? ServKindId { get; set; }
    public int? ServItemId { get; set; }
}
