using LinkWin.Core.Dtos;

namespace LinkWin.Dtos.Bzss.Base;

public class Serv3NameQueryDto : PagedQuery
{
    public long? ServKindId { get; set; }
}
