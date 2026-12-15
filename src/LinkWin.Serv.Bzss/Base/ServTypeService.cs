using LinkWin.Repository;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Dtos.Bzss.Base;
using Mapster;

namespace LinkWin.Serv.Bzss.Base;

public partial class ServTypeService : IServTypeService
{
    private readonly IServTypeRepository _repo;

    public ServTypeService(IServTypeRepository repo)
    {
        _repo = repo;
    }

    public async Task<ServTypeDto?> GetAsync(long id)
    {
        var e = await _repo.GetAsync(id);
        return e == null ? null : e.Adapt<ServTypeDto>();
    }

    public async Task<PagedResult<ServTypeDto>> PageAsync(ServTypeQueryDto q)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, q.KindId);
        return new PagedResult<ServTypeDto>
        {
            Total = total,
            Items = items.Adapt<List<ServTypeDto>>()
        };
    }

    public Task<long> CreateAsync(ServTypeCreateDto dto)
        => _repo.InsertAsync(dto.Adapt<ServType>());

    public async Task UpdateAsync(long id, ServTypeUpdateDto dto)
    {
        var e = await _repo.GetAsync(id) ?? throw new BusinessException("记录不存在", 404);
        var before = AuditChanges.CaptureBefore(e);
        dto.Adapt(e);
        e.Id = id;
        await _repo.UpdateAsync(e, before);
    }

    public Task DeleteAsync(long id) => _repo.SoftDeleteAsync(id);
}
