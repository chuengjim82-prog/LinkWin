using LinkWin.Core.Dtos;

namespace LinkWin.Dtos.Base.Basc;

public class LangItemQuery : PagedQuery
{
    public int AreaId { get; set; }
    public int? MissingLanguageId { get; set; }
}
