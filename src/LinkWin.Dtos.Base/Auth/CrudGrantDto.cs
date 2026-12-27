namespace LinkWin.Dtos.Base.Auth;

public sealed record CrudGrantDto(string Version, int[] Add, int[] Remove, CrudMemberDto[] Members, int[] RemoveUsers);
