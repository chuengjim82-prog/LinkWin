using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Base.Auth;

[Table(Name = "tb_Auth_AppsMenu")]
public class AppsMenu : AuditEntity<int>
{
    public int? AppsId { get; set; }

    public int ParentId { get; set; }
    public int? CrudInfoId { get; set; }

    public string MenuCode { get; set; } = "";

    public int NameLtId { get; set; }
    public string? NameLtCn { get; set; }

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
}
