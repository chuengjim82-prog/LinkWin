namespace LinkWin.Dtos.Base.Auth;

public record UserAppOptionDto(long Id, string? AppsCode, string? AppsName, bool Granted);
