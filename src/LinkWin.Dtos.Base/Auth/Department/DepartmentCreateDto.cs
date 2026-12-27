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
