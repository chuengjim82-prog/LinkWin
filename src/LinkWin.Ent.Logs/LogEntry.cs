using LinkWin.Entity;
using System.Text.Json.Serialization;

namespace LinkWin.Ent.Logs;

[JsonDerivedType(typeof(LoginLog), "Login")]
[JsonDerivedType(typeof(AccessLog), "Access")]
[JsonDerivedType(typeof(OperationLog), "Operation")]
[JsonDerivedType(typeof(ExceptionLog), "Exception")]
[JsonDerivedType(typeof(DataChangeLog), "DataChange")]
public abstract class LogEntry : EntityBase<long>
{
    public Guid EventId { get; set; } = Guid.NewGuid();
    public string TraceId { get; set; } = "";
    public string ServiceName { get; set; } = "";
    public int? AppsId { get; set; }
    public string? AppsCode { get; set; }
    public string? AppsName { get; set; }
    public int? UserId { get; set; }
    public string? UserName { get; set; }
    public string? NickName { get; set; }
    public Guid? SessionId { get; set; }
    public string? ClientIp { get; set; }
    public DateTime CreateTime { get; set; } = DateTime.UtcNow;
    public string? Remark { get; set; }
}
