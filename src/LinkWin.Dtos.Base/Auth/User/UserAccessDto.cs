namespace LinkWin.Dtos.Base.Auth;

public record UserAccessDto(int AppsId, bool IsAdmin, DateTime? BegDate, DateTime? EndDate);
