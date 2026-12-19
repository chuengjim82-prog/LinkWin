using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.FinsCg;
using LinkWin.Repo.Bzss.FinsCg;
using Mapster;

namespace LinkWin.Serv.Bzss.FinsCg;

public partial class BjInfoService
{
    public async Task<PagedResult<BjInfoDto>> SearchAsync(BjInfoSearchDto q, CancellationToken ct = default)
    {
        if (q.SupplierId is <= 0 || q.ServKindId is <= 0 || q.ServTypeId is <= 0 || q.CgBjTplId is <= 0)
            throw new BusinessException("供应商、业务类型、业务子类和报价模板的编号必须为正整数");

        var quote = BjSearch.ParseDateRange(q.QuoDateFrom, q.QuoDateTo, "报价日期");
        var validity = BjSearch.ParseDateRange(q.ValidFrom, q.ValidTo, "有效期");
        var filter = new BjInfoSearchFilter(
            Keyword: q.Keyword,
            BjCodes: BjSearch.NormalizeCodes(q.BjCodes),
            BjName: q.BjName,
            SupplierId: q.SupplierId,
            ServKindId: q.ServKindId,
            ServTypeId: q.ServTypeId,
            CgBjTplId: q.CgBjTplId,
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
