namespace LinkWin.Repo.Base.Auth;

public sealed record SessionGrant(string AppsCode, string AppsName, bool IsAdmin, int Id, string? WebUrl,
    int? Preference, int NameLtId, bool AppAdmin, int AvatarId, string? TimeZone = null, string? NameLtCn = null);
