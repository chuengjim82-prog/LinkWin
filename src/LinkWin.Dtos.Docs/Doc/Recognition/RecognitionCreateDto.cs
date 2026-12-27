using System.ComponentModel.DataAnnotations;

namespace LinkWin.Dtos.Docs.Doc;

public sealed class RecognitionCreateDto
{
    [MaxLength(64)] public string? ProfileCode { get; init; }
    public Guid RequestId { get; init; }
    [Required, StringLength(50)] public string SourceType { get; init; } = "";
    [Range(1, int.MaxValue)] public int BusinessId { get; init; }
    [Range(1, int.MaxValue)] public int AttachmentId { get; init; }
    [Range(1, int.MaxValue)] public int FormFileId { get; init; }
}
