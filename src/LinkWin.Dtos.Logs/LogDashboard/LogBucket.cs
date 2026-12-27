namespace LinkWin.Dtos.Logs;

public sealed class LogBucket
{
    public string Kind { get; set; } = "";
    public int HourOffset { get; set; }
    public string? Label { get; set; }
    public string? ChangeType { get; set; }
    public long Total { get; set; }
}
