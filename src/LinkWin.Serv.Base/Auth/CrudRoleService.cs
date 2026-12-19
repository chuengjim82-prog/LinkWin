using LinkWin.Repository;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repo.Base.Auth;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;
using Mapster;

namespace LinkWin.Serv.Base.Auth;

public partial class CrudRoleService : ICrudRoleService
{
    private readonly ICrudRoleRepository _repo;

    public CrudRoleService(ICrudRoleRepository repo)
    {
        _repo = repo;
    }

    public async Task<CrudRoleDto?> GetAsync(long id, CancellationToken ct = default)
    {
        var e = await _repo.GetAsync(id, ct);
        return e == null ? null : e.Adapt<CrudRoleDto>();
    }

    public async Task<PagedResult<CrudRoleDto>> PageAsync(CrudRoleQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, q.All, ct);
        return new PagedResult<CrudRoleDto>
        {
            Total = total,
            Items = items.Adapt<List<CrudRoleDto>>()
        };
    }

    public Task<long> CreateAsync(CrudRoleCreateDto dto)
        => _repo.InsertAsync(dto.Adapt<CrudRole>());

    public async Task UpdateAsync(long id, CrudRoleUpdateDto dto)
    {
        var e = await _repo.GetAsync(id) ?? throw new BusinessException("记录不存在", ApiCodes.NotFound);
        var before = AuditChanges.CaptureBefore(e);
        dto.Adapt(e);
        e.Id = id;
        await _repo.UpdateAsync(e, before);
    }

    public Task DeleteAsync(long id) => _repo.SoftDeleteAsync(id);
}
