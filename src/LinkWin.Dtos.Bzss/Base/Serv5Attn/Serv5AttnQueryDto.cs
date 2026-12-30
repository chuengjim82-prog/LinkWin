using LinkWin.Core.Dtos;

namespace LinkWin.Dtos.Bzss.Base;

public class Serv5AttnQueryDto : PagedQuery
{
    public bool? IsActived { get; set; }
    public int? ServKindId { get; set; }
}
