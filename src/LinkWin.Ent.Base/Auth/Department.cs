using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Base.Auth;

[Table(Name = "tb_Auth_Department")]
public class Department : AuditEntity<int>
{
    public int ParentId { get; set; }
    public string DeptCode { get; set; } = "";
    public int NameLtId { get; set; }
    public string? NameLtCn { get; set; }
    public byte DeptType { get; set; }
    public int SortIndex { get; set; }
    public int DirectorId { get; set; }
    public string? Remark { get; set; }
    public bool IsActived { get; set; }
}
