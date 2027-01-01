using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Bzss.Base;

[Table(Name = "vw_Finis_FeeItem", DisableSyncStructure = true)]
public class FeeItemView : AuditView<int>
{
    public int NameLtId { get; set; }
    public string? NameLtCn { get; set; }
    public int? FeeUnitNameLtId { get; set; }
    public string? FeeUnitNameLtCn { get; set; }
    public int SortIndex { get; set; }
    public bool IsActived { get; set; }
    public bool IsSale { get; set; }
    public bool IsBuy { get; set; }
}
