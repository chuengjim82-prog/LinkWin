namespace LinkWin.Dtos.Base.Auth;

public record UserAccessDto(int AppsId, bool IsAdmin, DateTime? BegDate, DateTime? EndDate);

public class UserDto
{
    public int EmployeeId { get; set; }
    public string? EmployeeName { get; set; }
    public string? CompanyName { get; set; }
    public string? DepartmentName { get; set; }
    public string? GrantedApps { get; set; }
    public int? Language { get; set; }
    public string? LanguageName { get; set; }
    public int Id { get; set; }
    public string UserName { get; set; } = "";
    public string NickName { get; set; } = "";
    public string Avatar { get; set; } = "";
    public string Phone { get; set; } = "";
    public string Email { get; set; } = "";
    public string? FsOpenId { get; set; }
    public bool IsAdmin { get; set; }
    public bool IsActived { get; set; }
    public string? Remark { get; set; }
    public bool IsDeleted { get; set; }
    public int CreatorId { get; set; }
    public string CreatorNic { get; set; } = "";
    public DateTime CreateTime { get; set; }
    public int? UpdaterId { get; set; }
    public string? UpdaterNic { get; set; }
    public DateTime? UpdateTime { get; set; }
    public int? DeleterId { get; set; }
    public string? DeleterNic { get; set; }
    public DateTime? DeleteTime { get; set; }
}
