using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.FinsXs;
using LinkWin.Repo.Bzss.FinsXs;
using Mapster;

namespace LinkWin.Serv.Bzss.FinsXs;

public partial class BjInfoService
{
    public async Task<PagedResult<BjInfoDto>> SearchAsync(BjInfoSearchDto q, CancellationToken ct = default)
    {
        if (q.CustomerId is <= 0 || q.ServKindId is <= 0 || q.ServTypeId is <= 0 || q.XsBjTplId is <= 0)
            throw new BusinessException("客户、业务类型、业务子类和报价模板的编号必须为正整数");

        var quote = BjSearch.ParseDateRange(q.QuoDateFrom, q.QuoDateTo, "报价日期");
        var validity = BjSearch.ParseDateRange(q.ValidFrom, q.ValidTo, "有效期");
        var filter = new BjInfoSearchFilter(
            Keyword: q.Keyword,
            BjCodes: BjSearch.NormalizeCodes(q.BjCodes),
            BjName: q.BjName,
            CustomerId: q.CustomerId,
            ServKindId: q.ServKindId,
            ServTypeId: q.ServTypeId,
            XsBjTplId: q.XsBjTplId,
            SettType: q.SettType,
            Currency: q.Currency,
            Statusi: q.Statusi,
            QuoDateFrom: quote.From,
            QuoDateBefore: quote.Before,
            ValidFrom: validity.From,
            ValidBefore: validity.Before);

        var (total, items) = await _repo.SearchAsync(q.Page, q.Size, filter, ct);
        return new PagedResult<BjInfoDto> { Total = total, Items = items.Adapt<List<BjInfoDto>>() };
    }
}
