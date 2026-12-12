namespace LinkWin.Repository;

public static class KeywordQueryExtensions
{
    public static string? Normalize(string? keyword) =>
        string.IsNullOrWhiteSpace(keyword) ? null : keyword.Trim();
}
