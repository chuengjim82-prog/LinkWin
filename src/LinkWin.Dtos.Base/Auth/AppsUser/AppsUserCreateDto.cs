namespace LinkWin.Dtos.Base.Auth;

public class AppsUserCreateDto
{
    public int? AppsId { get; set; }
    public int? UserId { get; set; }
    public bool IsAdmin { get; set; }
    public string? Remark { get; set; }
}
