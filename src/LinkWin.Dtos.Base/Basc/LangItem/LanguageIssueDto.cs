namespace LinkWin.Dtos.Base.Basc;

public sealed class LanguageIssueDto
{
    public string Kind { get; set; } = "";
    public int? AppsId { get; set; }
    public string? AreaCode { get; set; }
    public int? ItemId { get; set; }
    public string? TextCode { get; set; }
    public string? Original { get; set; }
    public string? LangCode { get; set; }
    public string? Actual { get; set; }
    public string? Suggestion { get; set; }
    public string? SourceTable { get; set; }
    public int? SourceId { get; set; }
}
