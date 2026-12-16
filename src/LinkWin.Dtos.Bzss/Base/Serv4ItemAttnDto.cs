namespace LinkWin.Dtos.Bzss.Base;

public class Serv4ItemAttnDto
{
    public long Id { get; set; }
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
    public bool IsDeleted { get; set; }
    public long CreatorId { get; set; }
    public string CreatorNic { get; set; } = "";
    public DateTime CreateTime { get; set; }
    public long? UpdaterId { get; set; }
    public string? UpdaterNic { get; set; }
    public DateTime? UpdateTime { get; set; }
    public long? DeleterId { get; set; }
    public string? DeleterNic { get; set; }
    public DateTime? DeleteTime { get; set; }
}
