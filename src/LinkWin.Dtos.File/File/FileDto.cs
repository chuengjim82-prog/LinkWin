namespace LinkWin.Dtos.File;

public class FileDto
{
    public int Id { get; set; }
    public int? BucketId { get; set; }
    public int? FileAreaId { get; set; }
    public string? BucketName { get; set; }
    public string? AppName { get; set; }
    public string? AreaName { get; set; }
    public string? OwnerKey { get; set; }
    public int? OwnerId { get; set; }
    public string? FileNameO { get; set; }
    public string? FileNameN { get; set; }
    public string? FileType { get; set; }
    public long? FileSize { get; set; }
    public bool? IsDeleted { get; set; }
    public DateTime? CreateTime { get; set; }
    public int? DeleterId { get; set; }
    public string? DeleterNic { get; set; }
    public DateTime? DeleteTime { get; set; }
    public string? ObjectKey { get; set; }
    public string? FileUrl { get; set; }
}
