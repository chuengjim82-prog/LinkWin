namespace LinkWin.Dtos.Base.Auth;

public class LoginResultDto
{
    public int? LanguagePreference { get; set; }
    public int Language { get; set; }
    public string LangCode { get; set; } = "";
    public string LangName { get; set; } = "";
    public bool IsFromRtl { get; set; }
    public string Token { get; set; } = "";
    public int ExpiresIn { get; set; }
    public string UserName { get; set; } = "";
    public int AvatarId { get; set; }
    public string NickName { get; set; } = "";
}
