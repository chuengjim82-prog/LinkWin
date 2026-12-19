namespace LinkWin.Dtos.File;

public class InitiateUploadDto
{
    public string? BucketName { get; set; }
    public string? AppName { get; set; }
    public string? AreaName { get; set; }
    public string? OwnerKey { get; set; }
    public long OwnerId { get; set; }
    public string? FileName { get; set; }
    public long FileSize { get; set; }
    public string? FileType { get; set; }
    public int? ChunkSize { get; set; }
}
