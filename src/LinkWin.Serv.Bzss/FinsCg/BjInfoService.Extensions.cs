using System.Globalization;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.FinsCg;
using LinkWin.Repo.Bzss.FinsCg;
using Mapster;

namespace LinkWin.Serv.Bzss.FinsCg;

public partial class BjInfoService
{
    public async Task<PagedResult<BjInfoDto>> SearchAsync(BjInfoSearchDto q)
    {
        if (q.SupplierId is <= 0 || q.ServKindId is <= 0 || q.CgBjTplId is <= 0)
            throw new BusinessException("供应商、产品类别和报价模板的编号必须为正整数");

        var quote = ParseDateRange(q.QuoDateFrom, q.QuoDateTo, "报价日期");
        var validity = ParseDateRange(q.ValidFrom, q.ValidTo, "有效期");
        var filter = new BjInfoSearchFilter(
            Keyword: q.Keyword,
            BjCodes: NormalizeCodes(q.BjCodes),
            BjName: q.BjName,
            SupplierId: q.SupplierId,
            ServKindId: q.ServKindId,
            CgBjTplId: q.CgBjTplId,
            SettType: q.SettType,
            Currency: q.Currency,
            Statusi: q.Statusi,
            QuoDateFrom: quote.From,
            QuoDateBefore: quote.Before,
            ValidFrom: validity.From,
            ValidBefore: validity.Before);

        var (total, items) = await _repo.SearchAsync(q.Page, q.Size, filter);
        return new PagedResult<BjInfoDto> { Total = total, Items = items.Adapt<List<BjInfoDto>>() };
    }

    private static string[] NormalizeCodes(string[]? codes)
    {
        if (codes is null || codes.Length == 0) return Array.Empty<string>();

        var unique = new HashSet<string>(StringComparer.Ordinal);
        foreach (var code in codes)
        {
            if (string.IsNullOrWhiteSpace(code))
                throw new BusinessException("报价单号不能为空");
            unique.Add(code.Trim());
            if (unique.Count > 500)
                throw new BusinessException("报价单号去重后最多可查询 500 个");
        }
        return unique.ToArray();
    }

    private static (DateTime? From, DateTime? Before) ParseDateRange(string? start, string? end, string label)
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
