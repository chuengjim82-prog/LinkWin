namespace LinkWin.Dtos.File;

public class InitiateUploadResultDto
{
    public string SessionKey { get; set; } = "";
    public string UploadId { get; set; } = "";
    public string ObjectKey { get; set; } = "";
    public int ChunkSize { get; set; }
    public int TotalChunks { get; set; }
    public DateTime ExpireTime { get; set; }
}
