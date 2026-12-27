namespace LinkWin.Dtos.File;

public class FileAreaSaveDto
{
    public int BucketId { get; set; }
    public string? AppName { get; set; }
    public string? AreaName { get; set; }
    public string? OwnerKey { get; set; }
    public int? SortIndex { get; set; }
    public string? Remark { get; set; }
}
