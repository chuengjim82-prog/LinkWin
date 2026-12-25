using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Base.Auth;

[Table(Name = "tb_Auth_AppsUser")]
public class AppsUser : AuditEntity<int>
{
    public int? AppsId { get; set; }

    public int? UserId { get; set; }

    public bool IsAdmin { get; set; }
    public DateTime? BegDate { get; set; }
    public DateTime? EndDate { get; set; }

    public string? Remark { get; set; }
}
