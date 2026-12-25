using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Base.Auth;

[Table(Name = "tb_Auth_Employee")]
public class Employee : AuditEntity<int>
{
    public string EmpCode { get; set; } = "";
    public string EmpName { get; set; } = "";
    public string NameEn { get; set; } = "";
    public int AuthUserId { get; set; }
    public int CompanyId { get; set; }
    public string Phone { get; set; } = "";
    public string Email { get; set; } = "";
    public DateTime? EntryDate { get; set; }
    public DateTime? LeaveDate { get; set; }
    public byte EmpStatus { get; set; }
    public string? Remark { get; set; }
}
