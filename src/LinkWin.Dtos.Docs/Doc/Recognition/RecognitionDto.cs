using System.Text.Json;

namespace LinkWin.Dtos.Docs.Doc;

public sealed record RecognitionDto(int Id, Guid RequestId, string SourceType, int BusinessId,
    int AttachmentId, int FormFileId, string AttnType, byte Statusi, int AttemptCount,
    DateTime CreateTime, DateTime? FinishedAt, string? ErrorCode, JsonElement? Result, JsonElement? Validation);
