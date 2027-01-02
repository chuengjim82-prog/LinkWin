using LinkWin.Repository;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repo.Base.Auth;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;
using Mapster;

namespace LinkWin.Serv.Base.Auth;

public partial class CrudRoleCrudService : ICrudRoleCrudService
{
    private readonly ICrudRoleCrudRepository _repo;

    public CrudRoleCrudService(ICrudRoleCrudRepository repo)
    {
        _repo = repo;
    }

    public async Task<CrudRoleCrudDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var e = await _repo.GetAsync(id, ct);
        return e == null ? null : e.Adapt<CrudRoleCrudDto>();
    }

    public async Task<PagedResult<CrudRoleCrudDto>> PageAsync(CrudRoleCrudQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, ct);
        return new PagedResult<CrudRoleCrudDto>
        {
            Total = total,
            Items = items.Adapt<List<CrudRoleCrudDto>>()
        };
    }

    public Task<int> CreateAsync(CrudRoleCrudCreateDto dto)
        => _repo.InsertAsync(dto.Adapt<CrudRoleCrud>());

    public async Task UpdateAsync(int id, CrudRoleCrudUpdateDto dto)
    {
        var e = await _repo.GetAsync(id) ?? throw new BusinessException(MessageKeys.RecordNotFound, ApiCodes.NotFound);
        var before = AuditChanges.CaptureBefore(e);
        dto.Adapt(e);
        e.Id = id;
        await _repo.UpdateAsync(e, before);
    }

    public Task DeleteAsync(int id) => _repo.SoftDeleteAsync(id);
}
