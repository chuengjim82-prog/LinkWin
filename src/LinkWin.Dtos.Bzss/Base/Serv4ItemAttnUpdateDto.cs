namespace LinkWin.Dtos.Bzss.Base;

public class Serv4ItemAttnUpdateDto
{
    public long ServItemId { get; set; }
    public string FileNameEn { get; set; } = "";
    public string FileNameCn { get; set; } = "";
    public string AttnType { get; set; } = "";
    public string FileType { get; set; } = "";
    public int SortIndex { get; set; }
    public int DirtType { get; set; }
    public bool NeAudit { get; set; }
    public bool NeExtract { get; set; }
    public string? Remark { get; set; }
}
