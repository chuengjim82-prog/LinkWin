using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Base.Auth;

[Table(Name = "tb_Auth_CrudInfo")]
public class CrudInfo : AuditEntity<int>
{
    public int ParentId { get; set; }

    public string? CrudName { get; set; }

    public string CrudCode { get; set; } = "";

    public int CrudType { get; set; }

    public int SortIndex { get; set; }

    public string? Remark { get; set; }
}
