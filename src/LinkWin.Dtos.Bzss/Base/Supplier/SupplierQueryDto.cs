using LinkWin.Core.Dtos;

namespace LinkWin.Dtos.Bzss.Base;

public class SupplierQueryDto : PagedQuery
{
    public int[]? Ids { get; set; }
    public string? SuppType { get; set; }
}
