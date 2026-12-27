using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Docs.OcrAi;

[Table(Name = "tb_OcrAi_AiModelPrice")]
public sealed class AiModelPrice : EntityBase<int>
{
    public int ModelId { get; set; }
    public int MaxInputTokens { get; set; }
    [Column(Precision = 18, Scale = 8)]
    public decimal InputPrice { get; set; }
    [Column(Precision = 18, Scale = 8)]
    public decimal OutputPrice { get; set; }
}
