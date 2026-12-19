using LinkWin.Repository;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Dtos.Bzss.Base;
using Mapster;

namespace LinkWin.Serv.Bzss.Base;

public partial class FeeItemService : IFeeItemService
{
    private readonly IFeeItemRepository _repo;

    public FeeItemService(IFeeItemRepository repo)
    {
        _repo = repo;
    }

    public async Task<FeeItemDto?> GetAsync(long id, CancellationToken ct = default)
    {
        var e = await _repo.GetAsync(id, ct);
        return e == null ? null : e.Adapt<FeeItemDto>();
    }

    public async Task<PagedResult<FeeItemDto>> PageAsync(FeeItemQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, ct);
        return new PagedResult<FeeItemDto>
        {
            Total = total,
            Items = items.Adapt<List<FeeItemDto>>()
        };
    }

    public Task<long> CreateAsync(FeeItemCreateDto dto)
        => _repo.InsertAsync(dto.Adapt<FeeItem>());

    public async Task UpdateAsync(long id, FeeItemUpdateDto dto)
    {
        var e = await _repo.GetAsync(id) ?? throw new BusinessException("记录不存在", ApiCodes.NotFound);
        var before = AuditChanges.CaptureBefore(e);
        dto.Adapt(e);
        e.Id = id;
        await _repo.UpdateAsync(e, before);
    }

    public Task DeleteAsync(long id) => _repo.SoftDeleteAsync(id);
}
