using LinkWin.Core.Dtos;

namespace LinkWin.Dtos.Bzss.Base;

public class DlvStationQueryDto : PagedQuery
{
    public int? DlvRouteId { get; set; }
}
