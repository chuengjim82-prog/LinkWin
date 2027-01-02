using System.ComponentModel.DataAnnotations;

namespace LinkWin.Dtos.Fmis.Common;

public sealed class DeskQuery
{
    [Range(1,10000000)] public int Page { get; set; } = 1;
    [Range(1,200)] public int Size { get; set; } = 20;
    [MaxLength(100)] public string? Keyword { get; set; }
    public bool History { get; set; }
    public DateOnly? Today { get; set; }
}
