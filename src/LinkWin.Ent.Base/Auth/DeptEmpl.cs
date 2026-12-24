using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Base.Auth;

[Table(Name = "tb_Auth_DeptEmpl")]
public class DeptEmpl : AuditEntity<int>
{
    public int DeptId { get; set; }
    public int EmpId { get; set; }
    public byte EmpType { get; set; }
    public int SortIndex { get; set; }
    public bool IsPrimary { get; set; }
    public DateTime? BegDate { get; set; }
    public DateTime? EndDate { get; set; }
    public string? Remark { get; set; }
    public bool IsActived { get; set; }
}
