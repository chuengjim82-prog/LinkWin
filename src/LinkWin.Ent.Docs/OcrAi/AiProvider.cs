using FreeSql.DataAnnotations;
using LinkWin.Entity;
using System.Text.Json.Serialization;

namespace LinkWin.Ent.Docs.OcrAi;

[Table(Name = "tb_OcrAi_AiProvider")]
public sealed class AiProvider : EntityBase<int>
{
    public string Code { get; set; } = "";
    public int NameLtId { get; set; }
    public string Protocol { get; set; } = "";
    public string BaseUrl { get; set; } = "";
    [JsonIgnore] public byte[] ApiKeyEncrypted { get; set; } = [];
    public int TimeoutSeconds { get; set; }
    public bool IsEnabled { get; set; }
    public string? Remark { get; set; }
    public byte[] RowVer { get; set; } = [];
}
