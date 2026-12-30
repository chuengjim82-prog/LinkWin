namespace LinkWin.Dtos.Bzss.Base;

public class Serv5AttnCreateDto
{
    public int ServKindId { get; set; }
    public string AttnType { get; set; } = "";
    public Dictionary<string, string?> Names { get; set; } = new();
    public string FileType { get; set; } = "";
    public int SortIndex { get; set; }
    public bool IsActived { get; set; } = true;
    public bool NeExtract { get; set; }
    public string? OcrAction { get; set; }
    public string? Remark { get; set; }
}
