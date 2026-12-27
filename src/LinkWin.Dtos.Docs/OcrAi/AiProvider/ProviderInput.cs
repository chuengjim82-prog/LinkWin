using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace LinkWin.Dtos.Docs.OcrAi;

public sealed class ProviderInput
{
    [Required, RegularExpression(@"[A-Za-z0-9_.-]{1,64}")] public string Code { get; init; } = "";
    [Required, MaxLength(150)] public string Zh { get; init; } = "";
    [MaxLength(150)] public string? En { get; init; }
    [MaxLength(150)] public string? Ar { get; init; }
    [Required, MaxLength(500)] public string BaseUrl { get; set; } = "";
    [Required] public string Protocol { get; init; } = "OpenAICompatible";
    [Range(5,600)] public int TimeoutSeconds { get; init; } = 120;
    [MaxLength(4096)] public string? ApiKey { get; init; }
    [MaxLength(500)] public string? Remark { get; init; }
    public bool IsEnabled { get; init; }
    public byte[]? RowVer { get; init; }
}
