using LinkWin.Core.Dtos;

namespace LinkWin.Dtos.Bzss.Base;

public class PodPortQueryDto : PagedQuery
{
    public int? CountryId { get; set; }
}
