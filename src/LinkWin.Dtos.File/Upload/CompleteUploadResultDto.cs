namespace LinkWin.Dtos.File;

public class CompleteUploadResultDto
{
    public int Id { get; set; }
    public string FileNameO { get; set; } = "";
    public string FileNameN { get; set; } = "";
    public string FileUrl { get; set; } = "";
    public string ETag { get; set; } = "";
}
