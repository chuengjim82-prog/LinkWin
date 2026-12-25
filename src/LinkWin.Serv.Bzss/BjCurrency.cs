using LinkWin.Core.Dtos;
using LinkWin.Repo.Base.Base;

namespace LinkWin.Serv.Bzss;

internal static class BjCurrency
{
    internal static string Key(string? value) => value?.Trim().ToUpperInvariant() ?? "";

    internal static async Task<Dictionary<string, string>> ResolveAsync(
        ICurrencyRepository repository, IEnumerable<string> values)
    {
        // 费用批量添加时尚未计价，允许暂不指定币种。
        var result = new Dictionary<string, string> { [""] = "" };
        var keys = values.Select(Key).Where(x => x.Length > 0).Distinct().ToArray();
        if (keys.Length == 0) return result;
        if (keys.Any(x => x.Length > 50)) throw new BusinessException("币种编码过长");
        foreach (var code in await repository.FindCodesAsync(keys))
            result[Key(code)] = code;
        if (keys.Any(x => !result.ContainsKey(x)))
            throw new BusinessException("币种编码无效，请从币种列表中选择");
        return result;
    }
}
