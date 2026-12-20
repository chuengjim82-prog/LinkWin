namespace LinkWin.Dtos.Bzss.Order;

public class DefStatusDto
{
    public int Id { get; set; }
    public int NameLtId { get; set; }
    public string DisplayName { get; set; } = "";
    public IReadOnlyDictionary<string, string> Names { get; set; } = new Dictionary<string, string>();
    public int? ServKindId { get; set; }
    public int? ServTypeId { get; set; }
    public byte StatusLevel { get; set; }
    public int ObjectType { get; set; }
    public byte? Statusi { get; set; }
    public string Statuss { get; set; } = "";
    public string? DisColor { get; set; }
    public byte SortIndex { get; set; }
    public bool IsVisibled { get; set; }
    public bool IsFinished { get; set; }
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
