namespace LinkWin.Dtos.Base.Auth;

public class DataRoleCreateDto
{
    public int AppsId { get; set; }
    public int ParentId { get; set; }
    public Dictionary<string, string?> Names { get; set; } = new();
    public string RoleCode { get; set; } = "";
    public bool IsActived { get; set; } = true;
    public bool IsSystem { get; set; }
    public int SortIndex { get; set; }
    public string? Remark { get; set; }
}
