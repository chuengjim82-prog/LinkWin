namespace LinkWin.Dtos.Base.Auth;

public class CrudRoleCreateDto
{
    public int? AppsId { get; set; }
    public int ParentId { get; set; }
    public string? RoleCode { get; set; }
    public string RoleName { get; set; } = "";
    public int? SortIndex { get; set; }
    public bool IsSystem { get; set; }
    public string? Remark { get; set; }
}
