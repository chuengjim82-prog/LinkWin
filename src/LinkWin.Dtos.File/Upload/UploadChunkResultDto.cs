namespace LinkWin.Dtos.File;

public class UploadChunkResultDto
{
    public int PartNumber { get; set; }
    public string ETag { get; set; } = "";
    public int UploadedChunks { get; set; }
    public int TotalChunks { get; set; }
    public double PercentComplete { get; set; }
}
