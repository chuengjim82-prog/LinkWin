using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Bzss.Base;

[Table(Name = "vw_Base_Serv4ItemCost", DisableSyncStructure = true)]
public class Serv4ItemCostView : AuditView<int>
{
    public int ServKindId { get; set; }
    public int ServItemId { get; set; }

    public int FeeItemId { get; set; }

    public int SortIndex { get; set; }

    public int PayType { get; set; }
    public int? ServStatusId { get; set; }
    public int? ServStatusNameLtId { get; set; }
    public string? ServStatusNameLtCn { get; set; }
    public string? ServStatusCode { get; set; }

    public bool IsRequired { get; set; }

    public string? Remark { get; set; }

    public string ServItemCode { get; set; } = "";
    public int ServItemNameLtId { get; set; }
    public string? ServItemNameLtCn { get; set; }
    public int? ServItemIndex { get; set; }
    public int FeeItemNameLtId { get; set; }
    public string? FeeItemNameLtCn { get; set; }
    public int? FeeUnitNameLtId { get; set; }
    public string? FeeUnitNameLtCn { get; set; }
    public string? SuppType { get; set; }
    public bool? IsReimb { get; set; }
    public bool IsSale { get; set; }
    public bool IsBuy { get; set; }
}
