using System.ComponentModel.DataAnnotations;

namespace LinkWin.Dtos.Base.Auth;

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
