namespace LinkWin.Dtos.Base.Basc;

public class CodexDto
{
    public int Id { get; set; }
    public string Code { get; set; } = "";
    public string Name { get; set; } = "";
    public string Prefix { get; set; } = "";
    public string? DatePart { get; set; }
    public string NumBreak { get; set; } = "";
    public byte NumLength { get; set; }
    public int NumStart { get; set; }
    public int? NumLast { get; set; }
    public string? DateLast { get; set; }
    public string? Remark { get; set; }
    public bool IsActived { get; set; }
    public bool IsDeleted { get; set; }
    public int CreatorId { get; set; }
    public string CreatorNic { get; set; } = "";
    public DateTime CreateTime { get; set; }
    public int? UpdaterId { get; set; }
    public string? UpdaterNic { get; set; }
    public DateTime? UpdateTime { get; set; }
    public int? DeleterId { get; set; }
    public string? DeleterNic { get; set; }
    public DateTime? DeleteTime { get; set; }
}
