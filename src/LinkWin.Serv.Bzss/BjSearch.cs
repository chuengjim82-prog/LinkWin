using System.Globalization;
using LinkWin.Core.Dtos;

namespace LinkWin.Serv.Bzss;

internal static class BjSearch
{
    internal static string[] NormalizeCodes(string[]? codes, string label = "报价单号")
    {
        if (codes is null || codes.Length == 0) return Array.Empty<string>();

        var unique = new HashSet<string>(StringComparer.Ordinal);
        foreach (var code in codes)
        {
            if (string.IsNullOrWhiteSpace(code))
                throw new BusinessException($"{label}不能为空");
            unique.Add(code.Trim());
            if (unique.Count > 500)
                throw new BusinessException($"{label}去重后最多可查询 500 个");
        }
        return unique.ToArray();
    }

    internal static (DateTime? From, DateTime? Before) ParseDateRange(string? start, string? end, string label)
    {
        DateTime? Parse(string? value)
        {
            if (value is null) return null;
            if (!DateTime.TryParseExact(value, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var date))
                throw new BusinessException($"{label}须为有效日期，格式为 yyyy-MM-dd");
            return date;
        }

        var from = Parse(start);
        var to = Parse(end);
        if (from > to)
            throw new BusinessException($"{label}的开始日期不能晚于结束日期");

        // 截止日按次日零点前计算，保留当天有时分秒的记录。最大日期无需再加一天。
        return (from, to == DateTime.MaxValue.Date ? null : to?.AddDays(1));
    }
}
