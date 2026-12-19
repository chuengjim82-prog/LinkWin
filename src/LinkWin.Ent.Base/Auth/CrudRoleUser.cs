using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Base.Auth;

[Table(Name = "tb_Auth_CrudRoleUser")]
public class CrudRoleUser : CreateDeleteEntity<int>
{
    public int RoleId { get; set; }

    public int UserId { get; set; }
}
