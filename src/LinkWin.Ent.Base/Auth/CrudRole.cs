using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Base.Auth;

[Table(Name = "tb_Auth_CrudRole")]
public class CrudRole : AuditEntity<int>
{
    public int? AppsId { get; set; }

    public int ParentId { get; set; }

    public string? RoleCode { get; set; }

    public string RoleName { get; set; } = "";

    public int? SortIndex { get; set; }

    public bool IsSystem { get; set; }

    public string? Remark { get; set; }
}
