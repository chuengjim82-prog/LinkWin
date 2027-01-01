using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Bzss.Base;

[Table(Name = "vw_Finis_FeeItemX", DisableSyncStructure = true)]
public class FeeItemXView : AuditView<int>
{
    public int ServKindId { get; set; }
    public bool IsCommon { get; set; }
    public long ServItemId { get; set; }

    public int FeeItemId { get; set; }

    public byte SortIndex { get; set; }
    public string? Remark { get; set; }

    public string? ServKindCode { get; set; }
    public int? ServKindNameLtId { get; set; }
    public string? ServKindNameLtCn { get; set; }
    public int? ServKindIndex { get; set; }
    public string? ServItemCode { get; set; }
    public int? ServItemNameLtId { get; set; }
    public string? ServItemNameLtCn { get; set; }
    public int? ServItemIndex { get; set; }
    public int? FeeItemNameLtId { get; set; }
    public string? FeeItemNameLtCn { get; set; }
    public int? FeeItemIndex { get; set; }
    public int? FeeUnitId { get; set; }
    public int? FeeUnitNameLtId { get; set; }
    public string? FeeUnitNameLtCn { get; set; }
    public int? FeeUnitIndex { get; set; }
    public string? SuppType { get; set; }
    public bool? IsReimb { get; set; }
    public bool? IsSale { get; set; }
    public bool? IsBuy { get; set; }
    public bool? FeeItemIsActived { get; set; }
}
