using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Base.Auth;

[Table(Name = "tb_Auth_CrudRoleCrud")]
public class CrudRoleCrud : CreateDeleteEntity<int>
{
    public int CrudRoleId { get; set; }

    public int CrudInfoId { get; set; }
}
