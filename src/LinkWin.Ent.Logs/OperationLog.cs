using FreeSql.DataAnnotations;

namespace LinkWin.Ent.Logs;

[Table(Name = "tb_Logs_Operation")]
public sealed class OperationLog : LogEntry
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
