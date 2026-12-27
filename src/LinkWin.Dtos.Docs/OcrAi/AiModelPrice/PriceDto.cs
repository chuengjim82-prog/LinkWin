namespace LinkWin.Dtos.Docs.OcrAi;

public sealed class PriceDto
{
    public int Id { get; set; }
    public int ModelId { get; set; }
    public string ModelName { get; set; } = "";
    public string Provider { get; set; } = "";
    public string Currency { get; set; } = "";
    public int MaxInputTokens { get; set; }
    public decimal InputPrice { get; set; }
    public decimal OutputPrice { get; set; }
    public byte[] RowVer { get; set; } = [];
}
