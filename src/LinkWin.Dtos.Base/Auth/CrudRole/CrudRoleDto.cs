using LinkWin.Core.Localization;

namespace LinkWin.Dtos.Base.Auth;

public class CrudRoleDto : IDataNameDto
{
    public int Id { get; set; }
    public int AppsId { get; set; }
    public int ParentId { get; set; }
    public int NameLtId { get; set; }
    public IReadOnlyDictionary<string, string> Names { get; set; } = new Dictionary<string, string>();
    public string DisplayName { get; set; } = "";
    public string RoleName => DisplayName;
    public string RoleCode { get; set; } = "";
    public bool IsActived { get; set; } = true;
    public bool IsSystem { get; set; }
    public int SortIndex { get; set; }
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
