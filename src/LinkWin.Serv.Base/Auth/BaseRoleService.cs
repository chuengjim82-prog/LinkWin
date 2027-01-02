using LinkWin.Repository;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repo.Base.Auth;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;
using Mapster;

namespace LinkWin.Serv.Base.Auth;

public partial class BaseRoleService : IBaseRoleService
{
    private readonly IBaseRoleRepository _repo;

    public BaseRoleService(IBaseRoleRepository repo)
    {
        _repo = repo;
    }

    public async Task<BaseRoleDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var e = await _repo.GetAsync(id, ct);
        return e == null ? null : e.Adapt<BaseRoleDto>();
    }

    public async Task<PagedResult<BaseRoleDto>> PageAsync(BaseRoleQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, ct);
        return new PagedResult<BaseRoleDto>
        {
            Total = total,
            Items = items.Adapt<List<BaseRoleDto>>()
        };
    }

    public Task<int> CreateAsync(BaseRoleCreateDto dto)
        => _repo.InsertAsync(dto.Adapt<BaseRole>());

    public async Task UpdateAsync(int id, BaseRoleUpdateDto dto)
    {
        var e = await _repo.GetAsync(id) ?? throw new BusinessException(MessageKeys.RecordNotFound, ApiCodes.NotFound);
        var before = AuditChanges.CaptureBefore(e);
        dto.Adapt(e);
        e.Id = id;
        await _repo.UpdateAsync(e, before);
    }

    public Task DeleteAsync(int id) => _repo.SoftDeleteAsync(id);
}
