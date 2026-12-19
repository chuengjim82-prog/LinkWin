using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Bzss.Base;

[Table(Name = "tb_Base_Serv3Name")]
public class Serv3Name : AuditEntity<int>
{
    public int ServKindId { get; set; }

    public string Code { get; set; } = "";

    public string NameEn { get; set; } = "";

    public string NameCn { get; set; } = "";

    public int SortIndex { get; set; }

    public bool IsSale { get; set; }

    public bool IsBuy { get; set; }

    public string? Remark { get; set; }

    public bool IsActived { get; set; }
}
