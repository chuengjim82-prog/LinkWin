namespace LinkWin.Dtos.Base.Auth;

public class UserCreateDto
{
    public int? EmployeeId { get; set; }
    public UserAccessDto[]? Grants { get; set; }
    public int[]? AppIds { get; set; }
    public int? Language { get; set; }
    public string UserName { get; set; } = "";
    public string NickName { get; set; } = "";
    public string Password { get; set; } = "";
    public string Avatar { get; set; } = "";
    public string Phone { get; set; } = "";
    public string Email { get; set; } = "";
    public string? FsOpenId { get; set; }
    public bool IsAdmin { get; set; }
    public bool IsActived { get; set; }
    public string? Remark { get; set; }
}
