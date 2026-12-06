using LinkWin.Ent.Bzss.Basc;
using LinkWin.Repo.Bzss.Basc;
using LinkWin.Serv.Base.Abstractions;
using LinkWin.Dtos.Base;
using LinkWin.Dtos.Bzss.Basc;
using Mapster;

namespace LinkWin.Serv.Bzss.Basc;

public partial class OptionTypeService : IOptionTypeService
{
    private readonly IOptionTypeRepository _repo;

    public OptionTypeService(IOptionTypeRepository repo)
    {
        _repo = repo;
    }

    public async Task<OptionTypeDto?> GetAsync(long id)
    {
        var e = await _repo.GetAsync(id);
        return e == null ? null : e.Adapt<OptionTypeDto>();
    }

    public async Task<PagedResult<OptionTypeDto>> PageAsync(OptionTypeQueryDto q)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword);
        return new PagedResult<OptionTypeDto>
        {
            Total = total,
            Items = items.Adapt<List<OptionTypeDto>>()
        };
    }

    public Task<long> CreateAsync(OptionTypeCreateDto dto)
        => _repo.InsertAsync(dto.Adapt<OptionType>());

    public async Task UpdateAsync(long id, OptionTypeUpdateDto dto)
    {
        var e = await _repo.GetAsync(id) ?? throw new BusinessException("记录不存在", 404);
        dto.Adapt(e);
        e.Id = id;
        await _repo.UpdateAsync(e);
    }

    public Task DeleteAsync(long id) => _repo.SoftDeleteAsync(id);
}
