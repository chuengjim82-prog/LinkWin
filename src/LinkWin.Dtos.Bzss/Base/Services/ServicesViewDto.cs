namespace LinkWin.Dtos.Bzss.Base;

public class ServicesViewDto
{
    public int Id { get; set; }
    public int ServItemId { get; set; }
    public int ServNameId { get; set; }
    public int? SortIndex { get; set; }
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
    public string ServItemCode { get; set; } = "";
    public int ServItemNameLtId { get; set; }
    public string ServItemDisplayName { get; set; } = "";
    public IReadOnlyDictionary<string, string> ServItemNames { get; set; } = new Dictionary<string, string>();
    public int? ServItemIndex { get; set; }
    public string ServNameCode { get; set; } = "";
    public int ServNameNameLtId { get; set; }
    public string ServNameDisplayName { get; set; } = "";
    public IReadOnlyDictionary<string, string> ServNameNames { get; set; } = new Dictionary<string, string>();
    public int? ServNameIndex { get; set; }
}
