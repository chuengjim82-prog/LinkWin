using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Bzss.Base;

[Table(Name = "tb_Base_Serv2Type")]
public class Serv2Type : AuditEntity<int>
{
    public int ServKindId { get; set; }

    public string Code { get; set; } = "";

    public string NameEn { get; set; } = "";

    public string NameCn { get; set; } = "";

    public int? SortIndex { get; set; }

    public string? Remark { get; set; }

    public bool IsActived { get; set; }
}
