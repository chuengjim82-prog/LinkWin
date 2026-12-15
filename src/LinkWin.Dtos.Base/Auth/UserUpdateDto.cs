namespace LinkWin.Dtos.Base.Auth;

public class UserUpdateDto
{
    /// <summary>未传时不修改系统授权，空数组表示取消全部显式授权。</summary>
    public long[]? AppIds { get; set; }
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
