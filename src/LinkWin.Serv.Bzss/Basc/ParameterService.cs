using LinkWin.Ent.Bzss.Basc;
using LinkWin.Repo.Bzss.Basc;
using LinkWin.Serv.Base.Abstractions;
using LinkWin.Dtos.Base;
using LinkWin.Dtos.Bzss.Basc;
using Mapster;

namespace LinkWin.Serv.Bzss.Basc;

public partial class ParameterService : IParameterService
{
    private readonly IParameterRepository _repo;

    public ParameterService(IParameterRepository repo)
    {
        _repo = repo;
    }

    public async Task<ParameterDto?> GetAsync(long id)
    {
        var e = await _repo.GetAsync(id);
        return e == null ? null : e.Adapt<ParameterDto>();
    }

    public async Task<PagedResult<ParameterDto>> PageAsync(ParameterQueryDto q)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword);
        return new PagedResult<ParameterDto>
        {
            Total = total,
            Items = items.Adapt<List<ParameterDto>>()
        };
    }

    public Task<long> CreateAsync(ParameterCreateDto dto)
        => _repo.InsertAsync(dto.Adapt<Parameter>());

    public async Task UpdateAsync(long id, ParameterUpdateDto dto)
    {
        var e = await _repo.GetAsync(id) ?? throw new BusinessException("记录不存在", 404);
        dto.Adapt(e);
        e.Id = id;
        await _repo.UpdateAsync(e);
    }

    public Task DeleteAsync(long id) => _repo.SoftDeleteAsync(id);
}
