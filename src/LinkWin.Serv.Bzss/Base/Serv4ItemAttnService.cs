using LinkWin.Repository;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Dtos.Bzss.Base;
using Mapster;

namespace LinkWin.Serv.Bzss.Base;

public partial class Serv4ItemAttnService : IServ4ItemAttnService
{
    private readonly IServ4ItemAttnRepository _repo;

    public Serv4ItemAttnService(IServ4ItemAttnRepository repo)
    {
        _repo = repo;
    }

    public async Task<Serv4ItemAttnDto?> GetAsync(long id, CancellationToken ct = default)
    {
        var e = await _repo.GetAsync(id, ct);
        return e == null ? null : e.Adapt<Serv4ItemAttnDto>();
    }

    public async Task<PagedResult<Serv4ItemAttnDto>> PageAsync(Serv4ItemAttnQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, q.ServItemId, ct);
        return new PagedResult<Serv4ItemAttnDto>
        {
            Total = total,
            Items = items.Adapt<List<Serv4ItemAttnDto>>()
        };
    }

    public Task<long> CreateAsync(Serv4ItemAttnCreateDto dto)
        => _repo.InsertAsync(dto.Adapt<Serv4ItemAttn>());

    public async Task UpdateAsync(long id, Serv4ItemAttnUpdateDto dto)
    {
        var e = await _repo.GetAsync(id) ?? throw new BusinessException("记录不存在", ApiCodes.NotFound);
        var before = AuditChanges.CaptureBefore(e);
        dto.Adapt(e);
        e.Id = id;
        await _repo.UpdateAsync(e, before);
    }

    public Task DeleteAsync(long id) => _repo.SoftDeleteAsync(id);
}
