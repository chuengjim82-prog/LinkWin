using LinkWin.Ent.Bzss.Basc;
using LinkWin.Repo.Bzss.Basc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Basc;
using Mapster;

namespace LinkWin.Serv.Bzss.Basc;

public partial class OptionItemService : IOptionItemService
{
    private readonly IOptionItemRepository _repo;

    public OptionItemService(IOptionItemRepository repo)
    {
        _repo = repo;
    }

    public async Task<OptionItemDto?> GetAsync(long id, CancellationToken ct = default)
    {
        var e = await _repo.GetAsync(id, ct);
        return e == null ? null : e.Adapt<OptionItemDto>();
    }

    public async Task<PagedResult<OptionItemDto>> PageAsync(OptionItemQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, q.KindId, ct);
        return new PagedResult<OptionItemDto>
        {
            Total = total,
            Items = items.Adapt<List<OptionItemDto>>()
        };
    }

    public Task<long> CreateAsync(OptionItemCreateDto dto)
        => _repo.InsertAsync(dto.Adapt<OptionItem>());

    public async Task UpdateAsync(long id, OptionItemUpdateDto dto)
    {
        var e = await _repo.GetAsync(id) ?? throw new BusinessException("记录不存在", ApiCodes.NotFound);
        dto.Adapt(e);
        e.Id = id;
        await _repo.UpdateAsync(e);
    }

    public Task DeleteAsync(long id) => _repo.SoftDeleteAsync(id);
}
