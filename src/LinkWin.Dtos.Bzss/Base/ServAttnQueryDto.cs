using LinkWin.Core.Dtos;

namespace LinkWin.Dtos.Bzss.Base;

public class ServAttnQueryDto : PagedQuery
{
    public long? ServTypeId { get; set; }
}
