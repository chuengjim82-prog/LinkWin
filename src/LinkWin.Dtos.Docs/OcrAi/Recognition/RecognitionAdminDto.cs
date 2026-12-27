namespace LinkWin.Dtos.Docs.OcrAi;

public sealed class RecognitionAdminDto
{
    public int Id { get; set; }
    public string? OcrAction { get; set; }
    public int? ProfileId { get; set; }
    public string? ProfileCode { get; set; }
    public int? ProfileVersion { get; set; }
    public string? MatchType { get; set; }
    public string? MatchResult { get; set; }
    public int AppId { get; set; }
    public string SourceType { get; set; } = "";
    public int BusinessId { get; set; }
    public string AttnType { get; set; } = "";
    public string? ModelName { get; set; }
    public string? Provider { get; set; }
    public string? CreatorNic { get; set; }
    public byte Statusi { get; set; }
    public int AttemptCount { get; set; }
    public string? ErrorCode { get; set; }
    public DateTime CreateTime { get; set; }
    public DateTime? InvalidatedAt { get; set; }
    public string? ResultJson { get; set; }
    public string? ValidationJson { get; set; }
}
