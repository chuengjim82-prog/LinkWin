using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Bzss.Base;

[Table(Name = "vw_Base_Serv2Type", DisableSyncStructure = true)]
public class Serv2TypeView : AuditView<int>
{
    public int ServKindId { get; set; }
    public byte DetailType { get; set; }

    public string Code { get; set; } = "";

    public int NameLtId { get; set; }
    public string? NameLtCn { get; set; }

    public int? SortIndex { get; set; }

    public string? Remark { get; set; }

    public bool IsActived { get; set; }

    public string ServKindCode { get; set; } = "";

    public int ServKindNameLtId { get; set; }
    public string? ServKindNameLtCn { get; set; }

    public int ServKindIndex { get; set; }
}
