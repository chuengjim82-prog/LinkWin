namespace LinkWin.Dtos.Base.Auth;

public class AppsInfoCreateDto
{
    public string? AppsCode { get; set; }
    public Dictionary<string, string?> Names { get; set; } = new();
    public string AppKey { get; set; } = "";
    public string AppSecret { get; set; } = "";
    public string? WebUrl { get; set; }
    public int? SortIndex { get; set; }
    public string? Remark { get; set; }
}
