using LinkWin.Core.Dtos;

namespace LinkWin.Dtos.Bzss.Base;

public class Serv4ItemAttnQueryDto : PagedQuery
{
    public int? ServKindId { get; set; }
    public int? ServTypeId { get; set; }
    public int? ServItemId { get; set; }
}
