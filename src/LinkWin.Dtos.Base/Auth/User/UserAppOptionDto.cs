namespace LinkWin.Dtos.Base.Auth;

public record UserAppOptionDto(int Id, string? AppsCode, string? AppsName, bool Granted, bool IsAdmin, DateTime? BegDate, DateTime? EndDate);
