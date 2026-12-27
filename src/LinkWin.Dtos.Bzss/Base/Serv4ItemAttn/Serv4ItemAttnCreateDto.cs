namespace LinkWin.Dtos.Bzss.Base;

public class Serv4ItemAttnCreateDto
{
    public long ServItemId { get; set; }
    public string AttnType { get; set; } = "";
    public Dictionary<string, string?> Names { get; set; } = new();
    public string FileType { get; set; } = "";
    public int SortIndex { get; set; }
    public bool IsNeedful { get; set; } = true;
    public bool NeAudit { get; set; }
    public bool NeExtract { get; set; }
    public string? OcrAction { get; set; }
    public string? Remark { get; set; }
}
