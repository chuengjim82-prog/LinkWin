namespace LinkWin.Dtos.Base.Auth;

public class MenuTreeDto
{
    [System.Text.Json.Serialization.JsonIgnore] public int CrudInfoId { get; set; }
    [System.Text.Json.Serialization.JsonIgnore] public bool AllowAny { get; set; }
    [System.Text.Json.Serialization.JsonIgnore] public bool IsDirectory { get; set; }
    public string[] DeniedActions { get; set; } = [];
    public int Id { get; set; }
    public int ParentId { get; set; }
    public string MenuCode { get; set; } = "";
    public int NameLtId { get; set; }
    public IReadOnlyDictionary<string, string> Names { get; set; } = new Dictionary<string, string>();
    public string MenuName { get; set; } = "";
    public string MenuUrl { get; set; } = "";
    public string MenuIcon { get; set; } = "";
    /// <summary>仅有子项的目录使用。未配置时沿用默认展开。</summary>
    public bool? IsExpand { get; set; }
    public List<MenuTreeDto> Children { get; set; } = new();
}
