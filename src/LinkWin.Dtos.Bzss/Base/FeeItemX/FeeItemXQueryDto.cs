using LinkWin.Core.Dtos;

namespace LinkWin.Dtos.Bzss.Base;

public class FeeItemXQueryDto : PagedQuery
{
    public string? QuoteSide { get; set; }
    public int? ServKindId { get; set; }
    public int? ServTypeId { get; set; }
    public int? ServNameId { get; set; }
    public long? ServItemId { get; set; }
}
