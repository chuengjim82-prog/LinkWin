namespace LinkWin.Dtos.Base.Auth;

public record LanguagePreference([property: System.Text.Json.Serialization.JsonRequired] long? Language);

public class LoginResultDto
{
    public long? LanguagePreference { get; set; }
    public long Language { get; set; }
    public string LangCode { get; set; } = "";
    public string LangName { get; set; } = "";
    public bool IsFromRtl { get; set; }
    public string Token { get; set; } = "";
    public int ExpiresIn { get; set; }
    public string UserName { get; set; } = "";
    public string NickName { get; set; } = "";
}
