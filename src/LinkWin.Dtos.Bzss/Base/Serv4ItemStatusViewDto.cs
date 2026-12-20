namespace LinkWin.Dtos.Bzss.Base;

public class Serv4ItemStatusViewDto
{
    public int Id { get; set; }
    public int ServItemId { get; set; }
    public string DefStatusDisplayName { get; set; } = "";
    public IReadOnlyDictionary<string, string> DefStatusNames { get; set; } = new Dictionary<string, string>();
    public int DefStatusId { get; set; }
    public string? Remark { get; set; }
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
    public string ServItemCode { get; set; } = "";
    public int ServItemNameLtId { get; set; }
    public string ServItemDisplayName { get; set; } = "";
    public IReadOnlyDictionary<string, string> ServItemNames { get; set; } = new Dictionary<string, string>();
    public int? ServItemIndex { get; set; }
    public int ServKindId { get; set; }
    public bool ServItemActived { get; set; }
    public int? DefServKindId { get; set; }
    public int? ServTypeId { get; set; }
    public byte? StatusLevel { get; set; }
    public int? ObjectType { get; set; }
    public byte? Statusi { get; set; }
    public string? Statuss { get; set; }
    public int? DefStatusNameLtId { get; set; }
    public string? DisColor { get; set; }
    public byte? DefStatusIndex { get; set; }
    public bool? IsVisibled { get; set; }
    public bool? IsFinished { get; set; }
    public bool? IsActived { get; set; }
}
