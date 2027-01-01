using LinkWin.Core.Localization;
using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Base.Auth;

[Table(Name = "tb_Auth_CrudInfo")]
public class CrudInfo : AuditEntity<int>, IDataNameRow
{
    public int AppsId { get; set; }

    public int ParentId { get; set; }

    public int NameLtId { get; set; }
    public string? NameLtCn { get; set; }

    public string CrudCode { get; set; } = "";

    public byte CrudType { get; set; }

    public int DataInfoId { get; set; }

    public int SortIndex { get; set; }

    public string? Remark { get; set; }
}
