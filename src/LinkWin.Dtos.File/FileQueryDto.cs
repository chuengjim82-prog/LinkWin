using LinkWin.Core.Dtos;

namespace LinkWin.Dtos.File;

public class FileQueryDto : PagedQuery
{
    public int? BucketId { get; set; }
}
