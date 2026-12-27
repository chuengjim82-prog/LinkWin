using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Base.Auth;

[Table(Name = "tb_Auth_User")]
public class User : AuditEntity<int>
{
    [Column(StringLength = 100, DbType = "varchar(100)")]
    public string? TimeZone { get; set; }

    public int? Language { get; set; }

    public string UserName { get; set; } = "";

    public string NickName { get; set; } = "";

    public string Password { get; set; } = "";

    public string PwdSalt { get; set; } = "";

    public int AvatarId { get; set; }

    public string Phone { get; set; } = "";

    public string Email { get; set; } = "";

    public string? FsOpenId { get; set; }

    public bool IsAdmin { get; set; }

    public bool IsActived { get; set; }

    public string? Remark { get; set; }
}
