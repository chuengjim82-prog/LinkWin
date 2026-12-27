using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Base.Auth;

[Table(Name = "tb_Auth_DataRoleRuleItem")]
public class DataRoleRuleItem : AuditEntity<int>
{
    public int DataRoleRuleId { get; set; }
    public int TargetDataId { get; set; }
    public bool IncludeChildren { get; set; }
    public bool IsActived { get; set; }
    public string? Remark { get; set; }
}
