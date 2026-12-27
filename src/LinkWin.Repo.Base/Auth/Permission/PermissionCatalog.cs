namespace LinkWin.Repo.Base.Auth;

public sealed class PermissionCatalog
{
    public Dictionary<int, string> Apps { get; } = [];
    public List<(int? AppId, string Method, string Path, string Owner)> Routes { get; } = [];
    public List<(int? AppId, string Kind, string Target)> Issues { get; } = [];
}
