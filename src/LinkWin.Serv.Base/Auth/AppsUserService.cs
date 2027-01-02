using LinkWin.Repository;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repo.Base.Auth;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;
using Mapster;

namespace LinkWin.Serv.Base.Auth;

public partial class AppsUserService : IAppsUserService
{
    private readonly IAppsUserRepository _repo;

    public AppsUserService(IAppsUserRepository repo)
    {
        _repo = repo;
    }

    public async Task<AppsUserDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var e = await _repo.GetAsync(id, ct);
        return e == null ? null : e.Adapt<AppsUserDto>();
    }

    public async Task<PagedResult<AppsUserDto>> PageAsync(AppsUserQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, ct);
        return new PagedResult<AppsUserDto>
        {
            Total = total,
            Items = items.Adapt<List<AppsUserDto>>()
        };
    }

    public Task<int> CreateAsync(AppsUserCreateDto dto)
        => _repo.InsertAsync(dto.Adapt<AppsUser>());

    public async Task UpdateAsync(int id, AppsUserUpdateDto dto)
    {
        var e = await _repo.GetAsync(id) ?? throw new BusinessException(MessageKeys.RecordNotFound, ApiCodes.NotFound);
        var before = AuditChanges.CaptureBefore(e);
        dto.Adapt(e);
        e.Id = id;
        await _repo.UpdateAsync(e, before);
    }

    public Task DeleteAsync(int id) => _repo.SoftDeleteAsync(id);
}
