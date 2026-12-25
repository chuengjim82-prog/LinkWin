using FreeSql.DataAnnotations;

namespace LinkWin.Ent.Base.Auth;

public record AppAccess(int AppsId, bool IsAdmin, DateTime? BegDate, DateTime? EndDate);

[Table(Name="tb_Auth_UserSession")]
public sealed class AccountSession
{
    [Column(IsPrimary=true,IsIdentity=true)] public long Id { get; set; }
    public Guid SessionId { get; set; }
    public int UserId { get; set; }
    public DateTime LoginTime { get; set; }
    public DateTime LastActiveTime { get; set; }
    public DateTime ExpireTime { get; set; }
    public bool IsRevoked { get; set; }
    public DateTime? RevokedTime { get; set; }
}
