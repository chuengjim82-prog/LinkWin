namespace LinkWin.Dtos.Base.Auth;

public class UserUpdateDto
{
    /// <summary>未传时不修改系统授权，空数组表示取消全部显式授权。</summary>
    public int? EmployeeId { get; set; }
    public UserAccessDto[]? Grants { get; set; }
    public int[]? AppIds { get; set; }
    private int? _language;
    [System.Text.Json.Serialization.JsonIgnore]
    public bool HasLanguage { get; private set; }
    public int? Language
    {
        get => _language;
        set { _language = value; HasLanguage = true; }
    }

    public string UserName { get; set; } = "";
    public string NickName { get; set; } = "";
    /// <summary>留空表示不修改密码</summary>
    public string? Password { get; set; }
    public string Avatar { get; set; } = "";
    public string Phone { get; set; } = "";
    public string Email { get; set; } = "";
    public string? FsOpenId { get; set; }
    public bool IsAdmin { get; set; }
    public bool IsActived { get; set; }
    public string? Remark { get; set; }
}
