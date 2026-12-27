namespace LinkWin.Dtos.File;

public class FileAreaDto
{
    public int Id { get; set; }
    public int? BucketId { get; set; }
    public string? BucketName { get; set; }
    public string? AppName { get; set; }
    public string? AreaName { get; set; }
    public string? OwnerKey { get; set; }
    public int? SortIndex { get; set; }
    public string? Remark { get; set; }
    public int? CreatorId { get; set; }
    public string? CreatorNic { get; set; }
    public DateTime? CreateTime { get; set; }
    public int? UpdaterId { get; set; }
    public string? UpdaterNic { get; set; }
    public DateTime? UpdateTime { get; set; }
}
