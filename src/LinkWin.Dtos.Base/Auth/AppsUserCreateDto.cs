namespace LinkWin.Dtos.Base.Auth;

public class AppsUserCreateDto
{
    public long? AppsId { get; set; }
    public long? UserId { get; set; }
    public bool IsAdmin { get; set; }
    public string? Remark { get; set; }
}
