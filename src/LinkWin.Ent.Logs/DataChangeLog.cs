using FreeSql.DataAnnotations;

namespace LinkWin.Ent.Logs;

[Table(Name = "tb_Logs_DataChange")]
public sealed class DataChangeLog : LogEntry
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
