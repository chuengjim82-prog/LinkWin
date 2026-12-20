namespace LinkWin.Dtos.Bzss.Base;

public class FeeItemXViewDto
{
    public int Id { get; set; }
    public int ServKindId { get; set; }
    public int ServTypeId { get; set; }
    public long ServItemId { get; set; }
    public int FeeItemId { get; set; }
    public byte SortIndex { get; set; }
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
    public string? ServKindCode { get; set; }
    public int? ServKindNameLtId { get; set; }
    public int? ServKindIndex { get; set; }
    public string? ServTypeCode { get; set; }
    public int? ServTypeNameLtId { get; set; }
    public int? ServTypeIndex { get; set; }
    public string? ServItemCode { get; set; }
    public int? ServItemNameLtId { get; set; }
    public int? ServItemIndex { get; set; }
    public int? FeeItemNameLtId { get; set; }
    public int? FeeItemIndex { get; set; }
    public int? FeeUnitId { get; set; }
    public int? FeeUnitNameLtId { get; set; }
    public int? FeeUnitIndex { get; set; }
    public string? SuppType { get; set; }
    public bool? IsReimb { get; set; }
    public bool? IsSale { get; set; }
    public bool? IsBuy { get; set; }
    public bool? FeeItemIsActived { get; set; }
    public string ServKindDisplayName { get; set; } = "";
    public IReadOnlyDictionary<string, string> ServKindNames { get; set; } = new Dictionary<string, string>();
    public string ServTypeDisplayName { get; set; } = "";
    public IReadOnlyDictionary<string, string> ServTypeNames { get; set; } = new Dictionary<string, string>();
    public string ServItemDisplayName { get; set; } = "";
    public IReadOnlyDictionary<string, string> ServItemNames { get; set; } = new Dictionary<string, string>();
    public string FeeItemDisplayName { get; set; } = "";
    public IReadOnlyDictionary<string, string> FeeItemNames { get; set; } = new Dictionary<string, string>();
    public string FeeUnitDisplayName { get; set; } = "";
    public IReadOnlyDictionary<string, string> FeeUnitNames { get; set; } = new Dictionary<string, string>();
}
