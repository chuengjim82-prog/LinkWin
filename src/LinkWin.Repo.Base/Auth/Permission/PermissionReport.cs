namespace LinkWin.Repo.Base.Auth;

public sealed class PermissionReport
{
    public record App(int Id, string Code, int NameId, DateTime? Start, DateTime? End);
    public record Feature(int Id, string Code, int NameId, int Resource, string? ResourceCode);
    public record Role(bool Data, int Id, string Code, int NameId, bool Enabled, DateTime? Start, DateTime? End);
    public record Rule(int RoleId, string Resource, byte Scope, bool Enabled, int? Target, bool Children);
    public List<App> Apps { get; } = [];
    public List<Feature> Features { get; } = [];
    public List<Role> Roles { get; } = [];
    public List<Rule> Rules { get; } = [];
    public Dictionary<int, List<int>> Sources { get; } = [];
    public DateTime Today { get; internal set; }
}
