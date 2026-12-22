using LinkWin.Dtos.Bzss;
using FreeSql;
using LinkWin.Ent.Bzss.FinsCg;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.FinsCg;

public partial class BjInfoRepository
{
    public async Task<(long total, List<BjInfo> items)> SearchAsync(int page, int size, BjInfoSearchFilter filter, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);

        // 保留原 GET 列表的关键字匹配范围，独立字段在此基础上继续收窄结果。
        var kw = KeywordQueryExtensions.Normalize(filter.Keyword);
        if (kw != null)
        {
            var statuses = QuoteStatus.MatchingCodes(kw);
            select = select.Where(x =>
                (x.BjCode != null && x.BjCode.StartsWith(kw)) ||
                (x.BjName != null && x.BjName.Contains(kw)) ||
                statuses.Contains(x.Statusi) ||
                (x.SettType != null && x.SettType.Contains(kw)) ||
                (x.Currency != null && x.Currency.Contains(kw)) ||
                (x.Remark != null && x.Remark.Contains(kw)));
        }

        var codes = filter.BjCodes;
        if (codes.Length > 0)
            select = select.Where(x => codes.Contains(x.BjCode));
        if (KeywordQueryExtensions.Normalize(filter.BjName) is string name)
            select = select.Where(x => x.BjName.Contains(name));
        if (filter.SupplierId is int supplierId)
            select = select.Where(x => x.SupplierId == supplierId);
        if (filter.ServKindId is int servKindId)
            select = select.Where(x => x.ServKindId == servKindId);
        if (filter.ServTypeId is int servTypeId)
            select = select.Where(x => x.ServTypeId == servTypeId);
        if (filter.CgBjTplId is int templateId)
            select = select.Where(x => x.CgBjTplId == templateId);
        if (filter.SettType is string settType)
            select = select.Where(x => x.SettType == settType);
        if (filter.Currency is string currency)
            select = select.Where(x => x.Currency == currency);
        if (filter.Statusi is int status)
            select = select.Where(x => x.Statusi == status);
        if (filter.QuoDateFrom is DateTime quoteFrom)
            select = select.Where(x => x.QuoDate >= quoteFrom);
        if (filter.QuoDateBefore is DateTime quoteBefore)
            select = select.Where(x => x.QuoDate < quoteBefore);

        // 有效期与查询区间只要有交集即可，两个区间各自的端点都可能落在对方区间外。
        if (filter.ValidFrom is DateTime validFrom)
            select = select.Where(x => x.EndDate >= validFrom);
        if (filter.ValidBefore is DateTime validBefore)
            select = select.Where(x => x.BegDate < validBefore);

        var total = await select.CountAsync(ct);
        var items = await select.OrderByDescending(x => x.CreateTime).OrderByDescending(x => x.Id)
            .Page(page, size).ToListAsync(ct);
        return (total, items);
    }
}
