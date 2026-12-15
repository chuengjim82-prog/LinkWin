namespace LinkWin.Dtos.Base.Auth;

public class AppsInfoUpdateDto
{
    public string? AppsCode { get; set; }
    public string? AppsName { get; set; }
    public string AppKey { get; set; } = "";
    public string AppSecret { get; set; } = "";
    public string? WebUrl { get; set; }
    public int? SortIndex { get; set; }
    public string? Remark { get; set; }
}
