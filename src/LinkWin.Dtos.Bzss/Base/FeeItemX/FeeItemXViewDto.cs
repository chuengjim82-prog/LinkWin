namespace LinkWin.Dtos.Bzss.Base;

public class FeeItemXViewDto : FeeItemXDto
{
    public string? ServKindCode { get; set; }
    public int? ServKindNameLtId { get; set; }
    public int? ServKindIndex { get; set; }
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
    public string ServItemDisplayName { get; set; } = "";
    public IReadOnlyDictionary<string, string> ServItemNames { get; set; } = new Dictionary<string, string>();
    public string FeeItemDisplayName { get; set; } = "";
    public IReadOnlyDictionary<string, string> FeeItemNames { get; set; } = new Dictionary<string, string>();
    public string FeeUnitDisplayName { get; set; } = "";
    public IReadOnlyDictionary<string, string> FeeUnitNames { get; set; } = new Dictionary<string, string>();
}
