using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Bzss.Base;

[Table(Name = "vw_Base_Services", DisableSyncStructure = true)]
public class ServicesView : AuditView<int>
{
    public int ServItemId { get; set; }

    public int ServNameId { get; set; }

    public int? SortIndex { get; set; }

    public string? Remark { get; set; }

    public bool IsActived { get; set; }

    public string ServItemCode { get; set; } = "";

    public string ServItemNameEn { get; set; } = "";

    public string ServItemNameCn { get; set; } = "";

    public int? ServItemIndex { get; set; }
    public string ServNameCode { get; set; } = "";

    public string ServNameNameEn { get; set; } = "";

    public string ServNameNameCn { get; set; } = "";

    public int? ServNameIndex { get; set; }
}
