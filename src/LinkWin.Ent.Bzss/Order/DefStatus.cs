using LinkWin.Core.Localization;
using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Bzss.Order;

[Table(Name = "tb_Order_DefStatus")]
public class DefStatus : AuditEntity<int>, IDataNameRow
{
    public int NameLtId { get; set; }

    public int ServKindId { get; set; }
    public int ServTypeId { get; set; }
    public int ParentId { get; set; }
    public int NxStatusiY { get; set; }
    public int NxStatusiN { get; set; }
    public bool CanCancel { get; set; }
    public byte StatusLevel { get; set; }
    public int ObjectType { get; set; }
    public int Statusi { get; set; }
    public string Statuss { get; set; } = "";
    public string? DisColor { get; set; }
    public byte SortIndex { get; set; }
    public bool IsVisibled { get; set; }
    public bool IsFinished { get; set; }

    public string? Remark { get; set; }

    public bool IsActived { get; set; }
}
