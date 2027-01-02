using LinkWin.Repository;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repo.Base.Auth;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;
using Mapster;

namespace LinkWin.Serv.Base.Auth;

public partial class CrudRoleUserService : ICrudRoleUserService
{
    private readonly ICrudRoleUserRepository _repo;

    public CrudRoleUserService(ICrudRoleUserRepository repo)
    {
        _repo = repo;
    }

    public async Task<CrudRoleUserDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var e = await _repo.GetAsync(id, ct);
        return e == null ? null : e.Adapt<CrudRoleUserDto>();
    }

    public async Task<PagedResult<CrudRoleUserDto>> PageAsync(CrudRoleUserQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, ct);
        return new PagedResult<CrudRoleUserDto>
        {
            Total = total,
            Items = items.Adapt<List<CrudRoleUserDto>>()
        };
    }

    public Task<int> CreateAsync(CrudRoleUserCreateDto dto)
        => _repo.InsertAsync(dto.Adapt<CrudRoleUser>());

    public async Task UpdateAsync(int id, CrudRoleUserUpdateDto dto)
    {
        var e = await _repo.GetAsync(id) ?? throw new BusinessException(MessageKeys.RecordNotFound, ApiCodes.NotFound);
        var before = AuditChanges.CaptureBefore(e);
        dto.Adapt(e);
        e.Id = id;
        await _repo.UpdateAsync(e, before);
    }

    public Task DeleteAsync(int id) => _repo.SoftDeleteAsync(id);
}
