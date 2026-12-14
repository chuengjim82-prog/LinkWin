using LinkWin.Core.Dtos;

namespace LinkWin.Dtos.Bzss.Base;

public class ServTypeQueryDto : PagedQuery
{
    public long? KindId { get; set; }
}
