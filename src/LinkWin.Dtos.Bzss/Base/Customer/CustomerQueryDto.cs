using LinkWin.Core.Dtos;

namespace LinkWin.Dtos.Bzss.Base;

public class CustomerQueryDto : PagedQuery
{
    public int[]? Ids { get; set; }
}
