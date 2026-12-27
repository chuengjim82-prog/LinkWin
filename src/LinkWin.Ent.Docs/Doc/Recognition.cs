using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Docs.Doc;

[Table(Name = "tb_OcrAi_Recognition")]
public sealed class Recognition : EntityBase<int>
{
    public string? OcrAction { get; set; }
    public int? ProfileId { get; set; }
    public string? ProfileCode { get; set; }
    public int? ProfileVersion { get; set; }
    public string? MatchType { get; set; }
    public string? MatchResult { get; set; }
    public int AppId { get; set; }
    public Guid RequestId { get; set; }
    public string SourceType { get; set; } = "";
    public int BusinessId { get; set; }
    public int AttachmentId { get; set; }
    public int FormFileId { get; set; }
    public string AttnType { get; set; } = "";
    public byte[]? InputPayload { get; set; }
    public byte[]? FileHash { get; set; }
    public string SchemaVersion { get; set; } = "";
    public string? Provider { get; set; }
    public string? ModelName { get; set; }
    public string? PromptVersion { get; set; }
    public byte Statusi { get; set; }
    public int AttemptCount { get; set; }
    public DateTime NextRunAt { get; set; }
    public DateTime? StartedAt { get; set; }
    public DateTime? LeaseUntil { get; set; }
    public DateTime? FinishedAt { get; set; }
    public string? ErrorCode { get; set; }
    public string? ErrorMessage { get; set; }
    public string? ResultJson { get; set; }
    public string? ValidationJson { get; set; }
    public string? AppliedJson { get; set; }
    public int? AppliedBy { get; set; }
    public DateTime? AppliedAt { get; set; }
    public DateTime? InvalidatedAt { get; set; }
    public int CreatorId { get; set; }
    public string? CreatorNic { get; set; }
    public DateTime CreateTime { get; set; }
    public int? UpdaterId { get; set; }
    public string? UpdaterNic { get; set; }
    public DateTime? UpdateTime { get; set; }
    public byte[] RowVer { get; set; } = [];
}
