using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Base.Auth;

[Table(Name = "tb_Auth_AppsInfo")]
public class AppsInfo : AuditEntity<int>
{
    public string? AppsCode { get; set; }

    public string? AppsName { get; set; }

    public string AppKey { get; set; } = "";

    public string AppSecret { get; set; } = "";

    public string? WebUrl { get; set; }

    public int? SortIndex { get; set; }

    public string? Remark { get; set; }
}
