using LinkWin.Core.Dtos;

namespace LinkWin.Dtos.Bzss.FinsCg;

public class BjTplInfoQueryDto : PagedQuery
{
    public string[]? BjCodes { get; set; }
    public string? BjName { get; set; }
    public long? ServKindId { get; set; }
    public long? ServTypeId { get; set; }
    public bool? IsActived { get; set; }
    public string? CreatorNic { get; set; }
    public string? Remark { get; set; }
    public string? CreatedFrom { get; set; }
    public string? CreatedTo { get; set; }
}
