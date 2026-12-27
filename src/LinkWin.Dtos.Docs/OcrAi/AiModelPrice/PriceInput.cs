using System.ComponentModel.DataAnnotations;

namespace LinkWin.Dtos.Docs.OcrAi;

public sealed class PriceInput
{
    [Range(1,int.MaxValue)] public int ModelId { get; init; }
    [Range(1,int.MaxValue)] public int MaxInputTokens { get; init; }
    [Required] public decimal? InputPrice { get; init; }
    [Required] public decimal? OutputPrice { get; init; }
    public byte[]? RowVer { get; init; }
}
