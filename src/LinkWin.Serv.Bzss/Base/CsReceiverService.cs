using LinkWin.Repository;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Dtos.Bzss.Base;
using Mapster;

namespace LinkWin.Serv.Bzss.Base;

public partial class CsReceiverService : ICsReceiverService
{
    private readonly ICsReceiverRepository _repo;

    public CsReceiverService(ICsReceiverRepository repo)
    {
        _repo = repo;
    }

    public async Task<CsReceiverDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var e = await _repo.GetAsync(id, ct);
        return e == null ? null : e.Adapt<CsReceiverDto>();
    }

    public async Task<PagedResult<CsReceiverDto>> PageAsync(CsReceiverQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, ct);
        return new PagedResult<CsReceiverDto>
        {
            Total = total,
            Items = items.Adapt<List<CsReceiverDto>>()
        };
    }

    public Task<int> CreateAsync(CsReceiverCreateDto dto)
        => _repo.InsertAsync(dto.Adapt<CsReceiver>());

    public async Task UpdateAsync(int id, CsReceiverUpdateDto dto)
    {
        var e = await _repo.GetAsync(id) ?? throw new BusinessException(MessageKeys.RecordNotFound, ApiCodes.NotFound);
        var before = AuditChanges.CaptureBefore(e);
        dto.Adapt(e);
        e.Id = id;
        await _repo.UpdateAsync(e, before);
    }

    public Task DeleteAsync(int id) => _repo.SoftDeleteAsync(id);
}
