using LinkWin.Repository;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Dtos.Bzss.Base;
using Mapster;

namespace LinkWin.Serv.Bzss.Base;

public partial class ServKindService : IServKindService
{
    private readonly IServKindRepository _repo;

    public ServKindService(IServKindRepository repo)
    {
        _repo = repo;
    }

    public async Task<ServKindDto?> GetAsync(long id)
    {
        var e = await _repo.GetAsync(id);
        return e == null ? null : e.Adapt<ServKindDto>();
    }

    public async Task<PagedResult<ServKindDto>> PageAsync(ServKindQueryDto q)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword);
        return new PagedResult<ServKindDto>
        {
            Total = total,
            Items = items.Adapt<List<ServKindDto>>()
        };
    }

    public Task<long> CreateAsync(ServKindCreateDto dto)
        => _repo.InsertAsync(dto.Adapt<ServKind>());

    public async Task UpdateAsync(long id, ServKindUpdateDto dto)
    {
        var e = await _repo.GetAsync(id) ?? throw new BusinessException("记录不存在", 404);
        var before = AuditChanges.CaptureBefore(e);
        dto.Adapt(e);
        e.Id = id;
        await _repo.UpdateAsync(e, before);
    }

    public Task DeleteAsync(long id) => _repo.SoftDeleteAsync(id);
}
