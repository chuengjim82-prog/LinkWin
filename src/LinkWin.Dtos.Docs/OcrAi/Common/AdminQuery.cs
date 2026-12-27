using System.ComponentModel.DataAnnotations;

namespace LinkWin.Dtos.Docs.OcrAi;

public sealed class AdminQuery
{
    [Range(1,10000000)] public int Page { get; init; } = 1;
    [Range(1,500)] public int Size { get; init; } = 20;
    [MaxLength(100)] public string? Keyword { get; init; }
    [MaxLength(100)] public string? TimeZone { get; init; }
    public string? Month { get; init; }
    [Range(0,4)] public int? Status { get; init; }
    public int? AppId { get; init; }
}
