namespace LinkWin.Dtos.Bzss;

public static class QuoteStatus
{
    private static readonly Dictionary<int, string> Labels = new()
    {
        [1] = "草稿",
        [2] = "待审核"
    };

    public static string Label(int code) => Labels.GetValueOrDefault(code) ?? $"状态 #{code}";

    public static int[] MatchingCodes(string keyword) =>
        Labels.Where(pair => pair.Value.Contains(keyword)).Select(pair => pair.Key).ToArray();
}
