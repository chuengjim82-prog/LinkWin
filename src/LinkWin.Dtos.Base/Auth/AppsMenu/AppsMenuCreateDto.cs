namespace LinkWin.Dtos.Base.Auth;

public class AppsMenuCreateDto
{
    public int? AppsId { get; set; }
    public int ParentId { get; set; }
    public int? CrudInfoId { get; set; }
    public string MenuCode { get; set; } = "";
    public Dictionary<string, string?> Names { get; set; } = new();
    public string MenuType { get; set; } = "";
    public string IconName { get; set; } = "";
    public string? RoutePath { get; set; }
    public string? Redirect { get; set; }
    public bool? OpenType { get; set; }
    public int SortIndex { get; set; }
    /// <summary>侧栏目录默认是否展开。更新时未指定则保留原配置。</summary>
    public bool? IsExpand { get; set; }
    public bool IsHided { get; set; }
    public bool AllowAny { get; set; }
    public string? Remark { get; set; }
}
