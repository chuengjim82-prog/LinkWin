using LinkWin.Repository;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repo.Base.Auth;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;
using Mapster;

namespace LinkWin.Serv.Base.Auth;

public partial class AppsInfoService : IAppsInfoService
{
    private readonly IAppsInfoRepository _repo;

    public AppsInfoService(IAppsInfoRepository repo)
    {
        _repo = repo;
    }

    public async Task<AppsInfoDto?> GetAsync(long id, CancellationToken ct = default)
    {
        var e = await _repo.GetAsync(id, ct);
        return e == null ? null : e.Adapt<AppsInfoDto>();
    }

    public async Task<PagedResult<AppsInfoDto>> PageAsync(AppsInfoQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, q.All, ct);
        return new PagedResult<AppsInfoDto>
        {
            Total = total,
            Items = items.Adapt<List<AppsInfoDto>>()
        };
    }

    public Task<long> CreateAsync(AppsInfoCreateDto dto)
        => _repo.InsertAsync(dto.Adapt<AppsInfo>());

    public async Task UpdateAsync(long id, AppsInfoUpdateDto dto)
    {
        var e = await _repo.GetAsync(id) ?? throw new BusinessException("记录不存在", ApiCodes.NotFound);
        var before = AuditChanges.CaptureBefore(e);
        dto.Adapt(e);
        e.Id = id;
        await _repo.UpdateAsync(e, before);
    }

    public Task DeleteAsync(long id) => _repo.SoftDeleteAsync(id);
}
