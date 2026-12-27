namespace LinkWin.Dtos.Docs.OcrAi;

public sealed class ProviderDto
{
    public int Id { get; set; }
    public int NameLtId { get; set; }
    public string Code { get; set; } = "";
    public string Zh { get; set; } = "";
    public string? En { get; set; }
    public string? Ar { get; set; }
    public string BaseUrl { get; set; } = "";
    public string Protocol { get; set; } = "";
    public int TimeoutSeconds { get; set; }
    public string? Remark { get; set; }
    public bool IsEnabled { get; set; }
    public bool HasKey { get; set; }
    public DateTime CreateTime { get; set; }
    public byte[] RowVer { get; set; } = [];
}
