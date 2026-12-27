using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Docs.OcrAi;

[Table(Name = "tb_OcrAi_AiUsage")]
public sealed class AiUsage : EntityBase<int>
{
    public int AppId { get; set; }
    public int RecognitionId { get; set; }
    public int AttemptNo { get; set; }
    public string AttnType { get; set; } = "";
    public int ModelId { get; set; }
    public string Provider { get; set; } = "";
    public string ModelName { get; set; } = "";
    public string Currency { get; set; } = "";
    public int? InputTokens { get; set; }
    public int? OutputTokens { get; set; }
    [Column(Precision = 18, Scale = 8)]
    public decimal? InputPrice { get; set; }
    [Column(Precision = 18, Scale = 8)]
    public decimal? OutputPrice { get; set; }
    [Column(Precision = 18, Scale = 8)]
    public decimal? InputAmount { get; set; }
    [Column(Precision = 18, Scale = 8)]
    public decimal? OutputAmount { get; set; }
    [Column(CanInsert = false, CanUpdate = false)]
    public int? TotalTokens { get; set; }
    [Column(CanInsert = false, CanUpdate = false, Precision = 18, Scale = 8)]
    public decimal? TotalAmount { get; set; }
    public int? DurationMs { get; set; }
    public bool? IsSuccess { get; set; }
    public string? ErrorCode { get; set; }
    public DateTime CreateTime { get; set; }
    public DateTime? FinishedAt { get; set; }
}
