using System.ComponentModel.DataAnnotations;

namespace LinkWin.Dtos.Base.Auth;

public class EmployeeCreateDto
{
    [Required, MaxLength(50)] public string EmpCode { get; set; } = "";
    [Required, MaxLength(100)] public string EmpName { get; set; } = "";
    [MaxLength(100)] public string NameEn { get; set; } = "";
    [MaxLength(100)] public string Phone { get; set; } = "";
    [MaxLength(100)] public string Email { get; set; } = "";
    public bool DisableAccount { get; set; }
    public int AuthUserId { get; set; }
    public int CompanyId { get; set; }
    public DateTime? EntryDate { get; set; }
    public DateTime? LeaveDate { get; set; }
    [Range(1,4)] public byte EmpStatus { get; set; }
    [MaxLength(255)] public string? Remark { get; set; }
    [Required] public List<DeptEmplCreateDto>? Assignments { get; set; }
    public string? Version { get; set; }
}
