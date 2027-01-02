namespace LinkWin.Dtos.Base.Auth;

public class AppsMenuDto
{
    public int Id { get; set; }
    public int? AppsId { get; set; }
    public int ParentId { get; set; }
    public int? CrudInfoId { get; set; }
    public string MenuCode { get; set; } = "";
    public int NameLtId { get; set; }
    public IReadOnlyDictionary<string, string> Names { get; set; } = new Dictionary<string, string>();
    public string MenuName { get; set; } = "";
    public string MenuType { get; set; } = "";
    public string IconName { get; set; } = "";
    public string? RoutePath { get; set; }
    public string? Redirect { get; set; }
    public bool? OpenType { get; set; }
    public int SortIndex { get; set; }
    public bool? IsExpand { get; set; }
    public bool IsHided { get; set; }
    public bool AllowAny { get; set; }
    public string? Remark { get; set; }
    public bool IsDeleted { get; set; }
    public int CreatorId { get; set; }
    public string CreatorNic { get; set; } = "";
    public DateTime CreateTime { get; set; }
    public int? UpdaterId { get; set; }
    public string? UpdaterNic { get; set; }
    public DateTime? UpdateTime { get; set; }
    public int? DeleterId { get; set; }
    public string? DeleterNic { get; set; }
    public DateTime? DeleteTime { get; set; }
}
