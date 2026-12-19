using LinkWin.Ent.Bzss.Basc;
using LinkWin.Repo.Bzss.Basc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Basc;
using Mapster;

namespace LinkWin.Serv.Bzss.Basc;

public partial class OptionKindService : IOptionKindService
{
    private readonly IOptionKindRepository _repo;

    public OptionKindService(IOptionKindRepository repo)
    {
        _repo = repo;
    }

    public async Task<OptionKindDto?> GetAsync(long id, CancellationToken ct = default)
    {
        var e = await _repo.GetAsync(id, ct);
        return e == null ? null : e.Adapt<OptionKindDto>();
    }

    public async Task<PagedResult<OptionKindDto>> PageAsync(OptionKindQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, ct);
        return new PagedResult<OptionKindDto>
        {
            Total = total,
            Items = items.Adapt<List<OptionKindDto>>()
        };
    }

    public Task<long> CreateAsync(OptionKindCreateDto dto)
        => _repo.InsertAsync(dto.Adapt<OptionKind>());

    public async Task UpdateAsync(long id, OptionKindUpdateDto dto)
    {
        var e = await _repo.GetAsync(id) ?? throw new BusinessException("记录不存在", ApiCodes.NotFound);
        dto.Adapt(e);
        e.Id = id;
        await _repo.UpdateAsync(e);
    }

    public Task DeleteAsync(long id) => _repo.SoftDeleteAsync(id);
}
