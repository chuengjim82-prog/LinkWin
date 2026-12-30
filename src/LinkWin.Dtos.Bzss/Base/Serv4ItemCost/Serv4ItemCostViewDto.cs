namespace LinkWin.Dtos.Bzss.Base;

public class Serv4ItemCostViewDto
{
    public int Id { get; set; }
    public int ServKindId { get; set; }
    public int ServItemId { get; set; }
    public string FeeItemDisplayName { get; set; } = "";
    public IReadOnlyDictionary<string, string> FeeItemNames { get; set; } = new Dictionary<string, string>();
    public int FeeItemId { get; set; }
    public int SortIndex { get; set; }
    public int PayType { get; set; }
    public int? ServStatusId { get; set; }
    public string? ServStatusCode { get; set; }
    public string? ServStatusDisplayName { get; set; }
    public IReadOnlyDictionary<string, string> ServStatusNames { get; set; } = new Dictionary<string, string>();
    public bool IsNecessary { get; set; }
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
    public string FeeItemUnit { get; set; } = "";
    public string? SuppType { get; set; }
    public bool? IsReimb { get; set; }
    public bool IsSale { get; set; }
    public bool IsBuy { get; set; }
}
