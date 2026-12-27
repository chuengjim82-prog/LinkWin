using System.ComponentModel.DataAnnotations;

namespace LinkWin.Dtos.Logs;

public sealed class DashboardQuery
{
    [Required] public DateTimeOffset? Start { get; set; }
    [Required] public DateTimeOffset? End { get; set; }
    [MaxLength(50)] public string? AppsCode { get; set; }
}
