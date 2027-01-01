using LinkWin.Core.Localization;
using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Base.Auth;

[Table(Name = "tb_Auth_DataRole")]
public class DataRole : AuditEntity<int>, IDataNameRow
{
    public int AppsId { get; set; }

    public int ParentId { get; set; }

    public int NameLtId { get; set; }
    public string? NameLtCn { get; set; }

    public string RoleCode { get; set; } = "";

    public bool IsActived { get; set; } = true;
    public bool IsSystem { get; set; }


    public int SortIndex { get; set; }

    public string? Remark { get; set; }
}
