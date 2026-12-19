using FreeSql.DataAnnotations;

namespace LinkWin.Ent.Logs;

[Table(Name = "tb_Logs_Exception")]
public sealed class ExceptionLog : LogEntry
{
    public string ExceptionType { get; set; } = "";
    public string? ExceptionMessage { get; set; }
    public string? StackTrace { get; set; }
    public string? InnerException { get; set; }
    public string? RequestPath { get; set; }
    public string? ControllerName { get; set; }
    public string? ActionName { get; set; }
}
