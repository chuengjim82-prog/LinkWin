using System.ComponentModel.DataAnnotations;

namespace LinkWin.Dtos.Base.Auth;

public class DepartmentCreateDto
{
    public int ParentId { get; set; }
    [Required, MaxLength(50)] public string DeptCode { get; set; } = "";
    public Dictionary<string, string?> Names { get; set; } = new();
    [Range(1,8)] public byte DeptType { get; set; }
    public int SortIndex { get; set; }
    public int DirectorId { get; set; }
    public bool IsActived { get; set; } = true;
    [MaxLength(255)] public string? Remark { get; set; }
    public string? Version { get; set; }
}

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

public class DeptEmplCreateDto
{
    public int Id { get; set; }
    [Range(1,int.MaxValue)] public int DeptId { get; set; }
    [Range(1,3)] public byte EmpType { get; set; }
    public bool IsPrimary { get; set; }
    public bool IsActived { get; set; } = true;
    public int SortIndex { get; set; }
    public DateTime? BegDate { get; set; }
    public DateTime? EndDate { get; set; }
    [MaxLength(255)] public string? Remark { get; set; }
}
