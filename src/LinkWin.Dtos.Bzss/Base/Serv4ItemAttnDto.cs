namespace LinkWin.Dtos.Bzss.Base;

public class Serv4ItemAttnDto
{
    public int Id { get; set; }
    public int ServItemId { get; set; }
    public string FileNameEn { get; set; } = "";
    public string FileNameCn { get; set; } = "";
    public string AttnType { get; set; } = "";
    public string FileType { get; set; } = "";
    public int SortIndex { get; set; }
    public int DirtType { get; set; }
    public bool NeAudit { get; set; }
    public bool NeExtract { get; set; }
    public string? Remark { get; set; }
    public bool IsDeleted { get; set; }
    public int CreatorId { get; set; }
    public string CreatorNic { get; set; } = "";
    public DateTime? CreateTime { get; set; }
    public int? UpdaterId { get; set; }
    public string? UpdaterNic { get; set; }
    public DateTime? UpdateTime { get; set; }
    public int? DeleterId { get; set; }
    public string? DeleterNic { get; set; }
    public DateTime? DeleteTime { get; set; }
}
