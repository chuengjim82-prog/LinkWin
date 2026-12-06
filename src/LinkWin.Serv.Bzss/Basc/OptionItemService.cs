using LinkWin.Ent.Bzss.Basc;
using LinkWin.Repo.Bzss.Basc;
using LinkWin.Serv.Base.Abstractions;
using LinkWin.Dtos.Base;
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

    public async Task<OptionItemDto?> GetAsync(long id)
    {
        var e = await _repo.GetAsync(id);
        return e == null ? null : e.Adapt<OptionItemDto>();
    }

    public async Task<PagedResult<OptionItemDto>> PageAsync(OptionItemQueryDto q)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword);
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
        var e = await _repo.GetAsync(id) ?? throw new BusinessException("记录不存在", 404);
        dto.Adapt(e);
        e.Id = id;
        await _repo.UpdateAsync(e);
    }

    public Task DeleteAsync(long id) => _repo.SoftDeleteAsync(id);
}
