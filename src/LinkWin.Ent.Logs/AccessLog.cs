using FreeSql.DataAnnotations;

namespace LinkWin.Ent.Logs;

[Table(Name = "tb_Logs_Access")]
public sealed class AccessLog : LogEntry
{
    public string RequestMethod { get; set; } = "";
    public string? RequestHost { get; set; }
    public string RequestPath { get; set; } = "";
    public string? RequestQuery { get; set; }
    public string? RequestBody { get; set; }
    public string? ContentType { get; set; }
    public long? ContentLength { get; set; }
    public string? ControllerName { get; set; }
    public string? ActionName { get; set; }
    public string? Referer { get; set; }
    public string? UserAgent { get; set; }
    public string? BrowserName { get; set; }
    public string? BrowserVersion { get; set; }
    public string? OsName { get; set; }
    public string? DeviceType { get; set; }
    public string? IpAddress { get; set; }
    public bool IsAuthenticated { get; set; }
    public DateTime RequestTime { get; set; }
    public DateTime ResponseTime { get; set; }
    public int StatusCode { get; set; }
    public int? ResultCode { get; set; }
    public string? ResultMessage { get; set; }
    public bool IsSuccess { get; set; }
    public long ElapsedMs { get; set; }
    public long? ResponseLength { get; set; }
}
