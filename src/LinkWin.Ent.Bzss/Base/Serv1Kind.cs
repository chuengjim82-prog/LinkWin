using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Bzss.Base;

[Table(Name = "tb_Base_Serv1Kind")]
public class Serv1Kind : AuditEntity<int>
{
    public string Code { get; set; } = "";

    public string NameEn { get; set; } = "";

    public string NameCn { get; set; } = "";

    public int SortIndex { get; set; }

    public string? Remark { get; set; }

    public bool IsActived { get; set; }
}
