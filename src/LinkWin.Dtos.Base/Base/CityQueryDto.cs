using LinkWin.Core.Dtos;

namespace LinkWin.Dtos.Base.Base;

public class CityQueryDto : PagedQuery
{
    public long? CountryId { get; set; }
}
