using LinkWin.Core.Localization;
using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Bzss.Base;

[Table(Name = "tb_Base_Serv6Status")]
public class Serv6Status : AuditEntity<int>, IDataNameRow
{
    public int NameLtId { get; set; }
    public string? NameLtCn { get; set; }

    public int ServKindId { get; set; }
    public int ServTypeId { get; set; }
    public int ServItemId { get; set; }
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
