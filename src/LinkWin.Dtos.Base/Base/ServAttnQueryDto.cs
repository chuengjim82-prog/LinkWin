using LinkWin.Core.Dtos;

namespace LinkWin.Dtos.Base.Base;

public class ServAttnQueryDto : PagedQuery
{
    public long? ServTypeId { get; set; }
}
