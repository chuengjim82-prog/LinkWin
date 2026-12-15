using LinkWin.Core.Dtos;

namespace LinkWin.Dtos.Bzss.Base;

public class Serv4ItemQueryDto : PagedQuery
{
    public long? ServKindId { get; set; }
}
