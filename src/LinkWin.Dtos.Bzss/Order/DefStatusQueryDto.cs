using LinkWin.Core.Dtos;

namespace LinkWin.Dtos.Bzss.Order;

public class DefStatusQueryDto : PagedQuery
{
    [System.ComponentModel.DataAnnotations.Range(1, 2)]
    public byte? StatusLevel { get; set; }
}
