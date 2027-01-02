using LinkWin.Repository;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repo.Base.Auth;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;
using Mapster;

namespace LinkWin.Serv.Base.Auth;

public partial class CrudItemService : ICrudItemService
{
    private readonly ICrudItemRepository _repo;

    public CrudItemService(ICrudItemRepository repo)
    {
        _repo = repo;
    }

    public async Task<CrudItemDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var e = await _repo.GetAsync(id, ct);
        return e == null ? null : e.Adapt<CrudItemDto>();
    }

    public async Task<PagedResult<CrudItemDto>> PageAsync(CrudItemQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, q.All, ct);
        return new PagedResult<CrudItemDto>
        {
            Total = total,
            Items = items.Adapt<List<CrudItemDto>>()
        };
    }

    public Task<int> CreateAsync(CrudItemCreateDto dto)
        => _repo.InsertAsync(dto.Adapt<CrudItem>());

    public async Task UpdateAsync(int id, CrudItemUpdateDto dto)
    {
        var e = await _repo.GetAsync(id) ?? throw new BusinessException(MessageKeys.RecordNotFound, ApiCodes.NotFound);
        var before = AuditChanges.CaptureBefore(e);
        dto.Adapt(e);
        e.Id = id;
        await _repo.UpdateAsync(e, before);
    }

    public Task DeleteAsync(int id) => _repo.SoftDeleteAsync(id);
}
