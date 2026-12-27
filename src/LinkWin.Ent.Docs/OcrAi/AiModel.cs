using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Docs.OcrAi;

[Table(Name = "vw_OcrAi_AiModel")]
public sealed class AiModel : EntityBase<int>
{
    public string Code { get; set; } = "";
    public int ProviderId { get; set; }
    public int NameLtId { get; set; }
    public string Zh { get; set; } = "";
    public string? En { get; set; }
    public string? Ar { get; set; }
    public decimal Temperature { get; set; }
    public int MaxTokens { get; set; }
    public bool DisableThinking { get; set; }
    public string? ExtraParams { get; set; }
    public bool ProviderEnabled { get; set; }
    public string Provider { get; set; } = "";
    public string ModelName { get; set; } = "";
    public string Currency { get; set; } = "";
    public bool IsEnabled { get; set; }
    public DateTime CreateTime { get; set; }
    public DateTime? UpdateTime { get; set; }
    public byte[] RowVer { get; set; } = [];
}
