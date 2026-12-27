namespace LinkWin.Repo.Base.Basc;

public partial interface ICodexRepository
{
    Task<string?> GenerateAsync(string code, CancellationToken ct = default);
}
