using LinkWin.Core.Dtos;

namespace LinkWin.Dtos.Bzss.Base;

public class CustPortQueryDto : PagedQuery
{
    public string? PortType { get; set; }
}
