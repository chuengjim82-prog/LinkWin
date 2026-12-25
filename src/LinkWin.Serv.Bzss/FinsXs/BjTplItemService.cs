using LinkWin.Repository;
using LinkWin.Repo.Base.Base;
using LinkWin.Ent.Bzss.FinsXs;
using LinkWin.Repo.Bzss.FinsXs;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.FinsXs;
using Mapster;

namespace LinkWin.Serv.Bzss.FinsXs;

public partial class BjTplItemService(IBjTplItemRepository repo, IBjTplInfoRepository templates,
    IServ3NameRepository products, ICurrencyRepository currencies) : IBjTplItemService
{
    private readonly IBjTplItemRepository _repo = repo;

    private async Task ValidateServicesAsync(BjTplItem row, bool checkFee)
    {
        var template = await templates.GetAsync(row.XsBjTplId)
            ?? throw new BusinessException("销售报价模板不存在", ApiCodes.NotFound);
        await BjServiceType.ValidateProductAsync(products, template.ServKindId, template.ServNameId, false);
        if (checkFee && !await _repo.AllowsFeeAsync(template.ServKindId, template.ServTypeId,
            template.ServNameId.GetValueOrDefault(), row.FeeItemId))
            throw new BusinessException("费用项目不适用于当前报价的产品服务");
    }

    public async Task<BjTplItemDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var e = await _repo.GetAsync(id, ct);
        return e == null ? null : e.Adapt<BjTplItemDto>();
    }

    public async Task<PagedResult<BjTplItemDto>> PageAsync(BjTplItemQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, q.XsBjTplId, ct);
        return new PagedResult<BjTplItemDto>
        {
            Total = total,
            Items = items.Adapt<List<BjTplItemDto>>()
        };
    }

    public async Task<int> CreateAsync(BjTplItemCreateDto dto) =>
        (await CreateBatchAsync([dto]))[0].Id;

    public async Task<List<BjTplItemDto>> CreateBatchAsync(List<BjTplItemCreateDto> input)
    {
        if (input.Count == 0 || input.Any(x => x == null || x.FeeItemId <= 0
            || x.XsBjTplId <= 0 || string.IsNullOrWhiteSpace(x.Unit) || x.Unit.Length > 50 || x.Remark?.Length > 255))
            throw new BusinessException("请检查产品服务、费用项目、单位及备注");
        if (input.Any(x => x.XsBjTplId != input[0].XsBjTplId)
            || input.Select(x => x.FeeItemId).Distinct().Count() != input.Count)
            throw new BusinessException("请选择同一报价下不重复的费用项目");
        var codes = await BjCurrency.ResolveAsync(currencies, input.Select(x => x.Currency));
        foreach (var line in input) line.Currency = codes[BjCurrency.Key(line.Currency)];
        var saved = await _repo.InsertBatchAsync(input.Adapt<List<BjTplItem>>());
        return saved.Adapt<List<BjTplItemDto>>();
    }

    public async Task UpdateAsync(int id, BjTplItemUpdateDto dto)
    {
        var e = await _repo.GetAsync(id) ?? throw new BusinessException("记录不存在", ApiCodes.NotFound);
        if (dto.XsBjTplId != e.XsBjTplId) throw new BusinessException("不能更换明细所属的报价模板");
        if (dto.Currency != e.Currency)
        {
            var codes = await BjCurrency.ResolveAsync(currencies, [dto.Currency]);
            dto.Currency = codes[BjCurrency.Key(dto.Currency)];
            if (dto.Currency.Length == 0 && !string.IsNullOrEmpty(e.Currency))
                throw new BusinessException("请选择币种");
        }
        var before = AuditChanges.CaptureBefore(e);
        var changedFee = dto.FeeItemId != e.FeeItemId;
        dto.Adapt(e);
        e.Id = id;
        await ValidateServicesAsync(e, changedFee);
        await _repo.UpdateAsync(e, before);
    }

    public Task DeleteAsync(int id) => _repo.SoftDeleteAsync(id);
}
