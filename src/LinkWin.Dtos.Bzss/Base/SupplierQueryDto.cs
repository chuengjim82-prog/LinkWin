using LinkWin.Core.Dtos;

namespace LinkWin.Dtos.Bzss.Base;

public class SupplierQueryDto : PagedQuery
{
    public long[]? Ids { get; set; }
}
