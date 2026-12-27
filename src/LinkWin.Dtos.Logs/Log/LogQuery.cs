using System.ComponentModel.DataAnnotations;

namespace LinkWin.Dtos.Logs;

public sealed class LogQuery
{
    [Range(1, 1000000)] public int Page { get; set; } = 1;
    [Range(1, 200)] public int Size { get; set; } = 20;
    public DateTimeOffset? Start { get; set; }
    public DateTimeOffset? End { get; set; }
    [MaxLength(100)] public string? TimeZone { get; set; }
    [MaxLength(50)] public string? AppsCode { get; set; }
    [MaxLength(128)] public string? UserName { get; set; }
    public int? UserId { get; set; }
    [MaxLength(64)] public string? TraceId { get; set; }
    [MaxLength(100)] public string? Keyword { get; set; }
    public bool? IsSuccess { get; set; }
    public bool LoginOnly { get; set; }
    [Range(0, 167)] public int? LoginSlot { get; set; }
    [MaxLength(10)] public string? RequestMethod { get; set; }
}
