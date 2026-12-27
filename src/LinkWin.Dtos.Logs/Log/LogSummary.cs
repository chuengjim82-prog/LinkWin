namespace LinkWin.Dtos.Logs;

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
