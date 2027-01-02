using LinkWin.Repository;
using LinkWin.Repo.Base.Basc;
using LinkWin.Ent.Bzss.FinsXs;
using LinkWin.Repo.Bzss.FinsXs;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.FinsXs;
using Mapster;

namespace LinkWin.Serv.Bzss.FinsXs;

public partial class BjItemService(IBjItemRepository repo, IBjInfoRepository quotes,
    IServ3NameRepository products, ICurrencyRepository currencies) : IBjItemService
{
    private readonly IBjItemRepository _repo = repo;

    private async Task ValidateServicesAsync(BjItem row)
    {
        var quote = await quotes.GetAsync(row.XsBjInfoId)
            ?? throw new BusinessException("销售报价单不存在", ApiCodes.NotFound);
        await BjServiceType.ValidateProductAsync(products, quote.ServKindId, quote.ServNameId, false);
    }

    public async Task<BjItemDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var e = await _repo.GetAsync(id, ct);
        return e == null ? null : e.Adapt<BjItemDto>();
    }

    public async Task<PagedResult<BjItemDto>> PageAsync(BjItemQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, q.XsBjInfoId, ct);
        return new PagedResult<BjItemDto>
        {
            Total = total,
            Items = items.Adapt<List<BjItemDto>>()
        };
    }

    public async Task<int> CreateAsync(BjItemCreateDto dto) =>
        (await CreateBatchAsync([dto]))[0].Id;

    public async Task<List<BjItemDto>> CreateBatchAsync(List<BjItemCreateDto> input)
    {
        if (input.Count == 0 || input.Any(x => x == null || x.FeeItemId <= 0
            || x.XsBjInfoId <= 0 || string.IsNullOrWhiteSpace(x.Unit) || x.Unit.Length > 50 || x.Remark?.Length > 255))
            throw new BusinessException("请检查产品服务、收支项目、单位及备注");
        if (input.Any(x => x.XsBjInfoId != input[0].XsBjInfoId)
            || input.Select(x => x.FeeItemId).Distinct().Count() != input.Count)
            throw new BusinessException("请选择同一报价下不重复的收支项目");
        var codes = await BjCurrency.ResolveAsync(currencies, input.Select(x => x.Currency));
        foreach (var line in input) line.Currency = codes[BjCurrency.Key(line.Currency)];
        var entities = input.Adapt<List<BjItem>>();
        foreach (var entity in entities) BjPricing.Validate(entity);
        var saved = await _repo.InsertBatchAsync(entities);
        return saved.Adapt<List<BjItemDto>>();
    }

    public async Task UpdateAsync(int id, BjItemUpdateDto dto)
    {
        var e = await _repo.GetAsync(id) ?? throw new BusinessException(MessageKeys.RecordNotFound, ApiCodes.NotFound);
        if (dto.XsBjInfoId != e.XsBjInfoId) throw new BusinessException("不能更换明细所属的报价单");
        if (dto.FeeItemId != e.FeeItemId || dto.Unit != e.Unit)
            throw new BusinessException("报价明细的收支项目和单位不允许修改");
        if (dto.Currency != e.Currency)
        {
            var codes = await BjCurrency.ResolveAsync(currencies, [dto.Currency]);
            dto.Currency = codes[BjCurrency.Key(dto.Currency)];
            if (dto.Currency.Length == 0 && !string.IsNullOrEmpty(e.Currency))
                throw new BusinessException("请选择币种");
        }
        var before = AuditChanges.CaptureBefore(e);
        dto.Adapt(e);
        e.Id = id;
        BjPricing.Validate(e);
        await ValidateServicesAsync(e);
        await _repo.UpdateAsync(e, before);
    }

    public Task DeleteAsync(int id) => _repo.SoftDeleteAsync(id);
}
