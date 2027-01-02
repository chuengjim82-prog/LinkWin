namespace LinkWin.Api.Base.Infrastructure;

public record AppGrant(string AppsCode, string AppsName,
    [property: System.Text.Json.Serialization.JsonIgnore] bool IsAdmin, int Id, string? WebUrl,
    [property: System.Text.Json.Serialization.JsonIgnore] int? Preference = null,
    [property: System.Text.Json.Serialization.JsonIgnore] int NameLtId = 0,
    [property: System.Text.Json.Serialization.JsonIgnore] bool AppAdmin = false,
    [property: System.Text.Json.Serialization.JsonIgnore] int AvatarId = 0,
    [property: System.Text.Json.Serialization.JsonIgnore] string? TimeZone = null,
    [property: System.Text.Json.Serialization.JsonIgnore] string? NameLtCn = null);
