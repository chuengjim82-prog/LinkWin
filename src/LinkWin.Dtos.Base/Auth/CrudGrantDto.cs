namespace LinkWin.Dtos.Base.Auth;

public sealed record CrudMemberDto(int UserId, DateTime? BegDate, DateTime? EndDate);
public sealed record CrudGrantDto(string Version, int[] Add, int[] Remove, CrudMemberDto[] Members, int[] RemoveUsers);
