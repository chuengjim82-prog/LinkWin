using System.ComponentModel.DataAnnotations;

namespace LinkWin.Dtos.Logs;

public sealed class LogQuery
{
    [Range(1, 1000000)] public int Page { get; set; } = 1;
    [Range(1, 200)] public int Size { get; set; } = 20;
    public DateTimeOffset? Start { get; set; }
    public DateTimeOffset? End { get; set; }
    [MaxLength(50)] public string? AppsCode { get; set; }
    [MaxLength(128)] public string? UserName { get; set; }
    public long? UserId { get; set; }
    [MaxLength(64)] public string? TraceId { get; set; }
    [MaxLength(100)] public string? Keyword { get; set; }
    public bool? IsSuccess { get; set; }
    public bool LoginOnly { get; set; }
    [Range(0, 167)] public int? LoginSlot { get; set; }
    [MaxLength(10)] public string? RequestMethod { get; set; }
}

public sealed class DashboardQuery
{
    [Required] public DateTimeOffset? Start { get; set; }
    [Required] public DateTimeOffset? End { get; set; }
    [MaxLength(50)] public string? AppsCode { get; set; }
}

public sealed class LogBucket
{
    public string Kind { get; set; } = "";
    public int HourOffset { get; set; }
    public string? Label { get; set; }
    public string? ChangeType { get; set; }
    public long Total { get; set; }
}

public record LogDashboard(List<LogBucket> Buckets, List<LogSummary> Recent);

public sealed class LogSummary
{
    public long Id { get; set; }
    public DateTime CreateTime { get; set; }
    public string? TraceId { get; set; }
    public string? AppsCode { get; set; }
    public string? AppsName { get; set; }
    public string? UserName { get; set; }
    public string? NickName { get; set; }
    public string? ServiceName { get; set; }
    public string? ClientIp { get; set; }
    public string? Category { get; set; }
    public string? Summary { get; set; }
    public string? Source { get; set; }
    public bool? IsSuccess { get; set; }
    public int? StatusCode { get; set; }
    public long? ElapsedMs { get; set; }
}
