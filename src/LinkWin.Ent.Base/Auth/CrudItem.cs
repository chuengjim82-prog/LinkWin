using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Base.Auth;

[Table(Name = "tb_Auth_CrudItem")]
public class CrudItem : AuditEntity<int>
{
    public int? CrudId { get; set; }

    public int ParentId { get; set; }

    public string Method { get; set; } = "";

    public string? ApiPath { get; set; }

    public string? Remark { get; set; }
}
