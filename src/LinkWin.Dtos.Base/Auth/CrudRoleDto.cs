namespace LinkWin.Dtos.Base.Auth;

public class CrudRoleDto
{
    public int Id { get; set; }
    public int? AppsId { get; set; }
    public int ParentId { get; set; }
    public string? RoleCode { get; set; }
    public string RoleName { get; set; } = "";
    public int? SortIndex { get; set; }
    public bool IsSystem { get; set; }
    public string? Remark { get; set; }
    public bool IsDeleted { get; set; }
    public int CreatorId { get; set; }
    public string CreatorNic { get; set; } = "";
    public DateTime CreateTime { get; set; }
    public int? UpdaterId { get; set; }
    public string? UpdaterNic { get; set; }
    public DateTime? UpdateTime { get; set; }
    public int? DeleterId { get; set; }
    public string? DeleterNic { get; set; }
    public DateTime? DeleteTime { get; set; }
}
