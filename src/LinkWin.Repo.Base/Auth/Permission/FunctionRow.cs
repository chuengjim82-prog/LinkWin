namespace LinkWin.Repo.Base.Auth;

public sealed record FunctionRow(int Id, int Parent, bool Granted, string? Method, string? Path, string? Action);
