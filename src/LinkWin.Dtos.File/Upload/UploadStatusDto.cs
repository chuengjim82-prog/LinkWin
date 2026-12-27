namespace LinkWin.Dtos.File;

public class UploadStatusDto
{
    public string SessionKey { get; set; } = "";
    public string Status { get; set; } = "";
    public int TotalChunks { get; set; }
    public int UploadedChunks { get; set; }
    public List<int> UploadedParts { get; set; } = new();
    public double PercentComplete { get; set; }
    public DateTime ExpireTime { get; set; }
    public bool IsExpired { get; set; }
}
