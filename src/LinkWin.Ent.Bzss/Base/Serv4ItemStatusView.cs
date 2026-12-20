using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Bzss.Base;

[Table(Name = "vw_Base_Serv4ItemStatus", DisableSyncStructure = true)]
public class Serv4ItemStatusView : AuditView<int>
{
    public int ServItemId { get; set; }

    public int DefStatusId { get; set; }

    public string? Remark { get; set; }

    public string ServItemCode { get; set; } = "";
    public int ServItemNameLtId { get; set; }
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
