using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Base.Auth;

[Table(Name = "tb_Auth_DataRoleRule")]
public class DataRoleRule : AuditEntity<int>
{
    public int DataRoleId { get; set; }
    public int DataInfoId { get; set; }
    public byte ScopeType { get; set; }
    public bool IsActived { get; set; }
    public string? Remark { get; set; }
}

[Table(Name = "tb_Auth_DataRoleRuleItem")]
public class DataRoleRuleItem : AuditEntity<int>
{
    public int DataRoleRuleId { get; set; }
    public int TargetDataId { get; set; }
    public bool IncludeChildren { get; set; }
    public bool IsActived { get; set; }
    public string? Remark { get; set; }
}
