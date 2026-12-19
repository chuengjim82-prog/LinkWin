using FreeSql.DataAnnotations;

namespace LinkWin.Ent.Logs;

[Table(Name = "tb_Logs_Login")]
public sealed class LoginLog : LogEntry
{
    public string LoginType { get; set; } = "";
    public DateTime LoginTime { get; set; }
    public bool IsSuccess { get; set; }
    public string? FailReason { get; set; }
    public string? BrowserName { get; set; }
    public string? OsName { get; set; }
    public string? DeviceType { get; set; }
    public string? UserAgent { get; set; }
}
