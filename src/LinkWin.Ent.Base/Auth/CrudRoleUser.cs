using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Base.Auth;

[Table(Name = "tb_Auth_CrudRoleUser")]
public class CrudRoleUser : CreateDeleteEntity<int>
{
    public int CrudRoleId { get; set; }

    public int AuthUserId { get; set; }
    public DateTime? BegDate { get; set; }
    public DateTime? EndDate { get; set; }
}
