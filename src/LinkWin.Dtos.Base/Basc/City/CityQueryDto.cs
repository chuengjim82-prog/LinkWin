using LinkWin.Core.Dtos;

namespace LinkWin.Dtos.Base.Basc;

public class CityQueryDto : PagedQuery
{
    public int? CountryId { get; set; }
}
