using LinkWin.Core.Dtos;

namespace LinkWin.Dtos.Bzss.Base;

public class Serv6StatusQueryDto : PagedQuery
{
    [System.ComponentModel.DataAnnotations.Range(1, 2)]
    public byte? StatusLevel { get; set; }
    [System.ComponentModel.DataAnnotations.Range(0, int.MaxValue)]
    public int? ServKindId { get; set; }
    [System.ComponentModel.DataAnnotations.Range(0, int.MaxValue)]
    public int? ServItemId { get; set; }
    [System.ComponentModel.DataAnnotations.Range(0, int.MaxValue)]
    public int? ServTypeId { get; set; }
}
