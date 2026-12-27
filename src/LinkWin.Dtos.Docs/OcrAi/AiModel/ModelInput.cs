using System.ComponentModel.DataAnnotations;

namespace LinkWin.Dtos.Docs.OcrAi;

public sealed class ModelInput
{
    [Required, RegularExpression(@"[A-Za-z0-9_.-]{1,64}")] public string Code { get; init; } = "";
    [Range(1,int.MaxValue)] public int ProviderId { get; init; }
    [Required, MaxLength(150)] public string Zh { get; init; } = "";
    [MaxLength(150)] public string? En { get; init; }
    [MaxLength(150)] public string? Ar { get; init; }
    [Range(0,2)] public decimal Temperature { get; init; }
    [Range(1,1048576)] public int MaxTokens { get; init; } = 8192;
    public bool DisableThinking { get; init; } = true;
    [MaxLength(8000)] public string? ExtraParams { get; set; }
    [Required, RegularExpression(@"[A-Za-z0-9_./:-]{1,128}")] public string ModelName { get; init; } = "";
    [Required, RegularExpression("[A-Z]{3}")] public string Currency { get; init; } = "";
    public bool IsEnabled { get; init; }
    public byte[]? RowVer { get; init; }
}
