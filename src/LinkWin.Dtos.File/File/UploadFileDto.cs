namespace LinkWin.Dtos.File;

public class UploadFileDto
{
    public string? BucketName { get; set; }
    public string? AppName { get; set; }
    public string? AreaName { get; set; }
    public string? OwnerKey { get; set; }
    public long OwnerId { get; set; }
}
