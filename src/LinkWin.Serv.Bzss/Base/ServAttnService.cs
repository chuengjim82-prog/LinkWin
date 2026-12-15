using LinkWin.Repository;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Dtos.Bzss.Base;
using Mapster;

namespace LinkWin.Serv.Bzss.Base;

public partial class ServAttnService : IServAttnService
{
    private readonly IServAttnRepository _repo;

    public ServAttnService(IServAttnRepository repo)
    {
        _repo = repo;
    }

    public async Task<ServAttnDto?> GetAsync(long id)
    {
        var e = await _repo.GetAsync(id);
        return e == null ? null : e.Adapt<ServAttnDto>();
    }

    public async Task<PagedResult<ServAttnDto>> PageAsync(ServAttnQueryDto q)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, q.ServTypeId);
        return new PagedResult<ServAttnDto>
        {
            Total = total,
            Items = items.Adapt<List<ServAttnDto>>()
        };
    }

    public Task<long> CreateAsync(ServAttnCreateDto dto)
        => _repo.InsertAsync(dto.Adapt<ServAttn>());

    public async Task UpdateAsync(long id, ServAttnUpdateDto dto)
    {
        var e = await _repo.GetAsync(id) ?? throw new BusinessException("记录不存在", 404);
        var before = AuditChanges.CaptureBefore(e);
        dto.Adapt(e);
        e.Id = id;
        await _repo.UpdateAsync(e, before);
    }

    public Task DeleteAsync(long id) => _repo.SoftDeleteAsync(id);
}
