using FreeSql.DataAnnotations;
using System.Text.Json.Serialization;

namespace LinkWin.Ent.Logs;

[JsonDerivedType(typeof(LoginLog), "Login")]
[JsonDerivedType(typeof(AccessLog), "Access")]
[JsonDerivedType(typeof(OperationLog), "Operation")]
[JsonDerivedType(typeof(ExceptionLog), "Exception")]
[JsonDerivedType(typeof(DataChangeLog), "DataChange")]
public abstract record LogEntry
{
    [Column(IsIdentity = true, IsPrimary = true)]
    public long Id { get; set; }
    public Guid EventId { get; set; } = Guid.NewGuid();
    public string TraceId { get; set; } = "";
    public string ServiceName { get; set; } = "";
    public long? AppsId { get; set; }
    public string? AppsCode { get; set; }
    public string? AppsName { get; set; }
    public long? UserId { get; set; }
    public string? UserName { get; set; }
    public string? NickName { get; set; }
    public Guid? SessionId { get; set; }
    public string? ClientIp { get; set; }
    public DateTime CreateTime { get; set; } = DateTime.UtcNow;
    public string? Remark { get; set; }
}

[Table(Name = "tb_Logs_Login")]
public sealed record LoginLog : LogEntry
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

[Table(Name = "tb_Logs_Access")]
public sealed record AccessLog : LogEntry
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

[Table(Name = "tb_Logs_Operation")]
public sealed record OperationLog : LogEntry
{
    public string? ModuleName { get; set; }
    public string OperationType { get; set; } = "";
    public string OperationName { get; set; } = "";
    public string? BusinessId { get; set; }
    public string? BusinessNo { get; set; }
    public string? OperationContent { get; set; }
    public bool IsSuccess { get; set; }
    public string? ResultMessage { get; set; }
}

[Table(Name = "tb_Logs_Exception")]
public sealed record ExceptionLog : LogEntry
{
    public string ExceptionType { get; set; } = "";
    public string? ExceptionMessage { get; set; }
    public string? StackTrace { get; set; }
    public string? InnerException { get; set; }
    public string? RequestPath { get; set; }
    public string? ControllerName { get; set; }
    public string? ActionName { get; set; }
}

[Table(Name = "tb_Logs_DataChange")]
public sealed record DataChangeLog : LogEntry
{
    public string DatabaseName { get; set; } = "";
    public string TableName { get; set; } = "";
    public string? TableDesc { get; set; }
    public string? RecordId { get; set; }
    public string ChangeType { get; set; } = "";
    public string? BeforeData { get; set; }
    public string? AfterData { get; set; }
    public string? ChangedFields { get; set; }
}
