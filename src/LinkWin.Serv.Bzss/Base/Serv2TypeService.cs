using LinkWin.Repository;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Dtos.Bzss.Base;
using Mapster;

namespace LinkWin.Serv.Bzss.Base;

public partial class Serv2TypeService : IServ2TypeService
{
    private readonly IServ2TypeRepository _repo;

    private readonly IServ1KindRepository _kinds;

    public Serv2TypeService(IServ2TypeRepository repo, IServ1KindRepository kinds)
    {
        _repo = repo;
        _kinds = kinds;
    }

    public async Task<Serv2TypeDto?> GetAsync(long id)
    {
        var e = await _repo.GetAsync(id);
        return e == null ? null : e.Adapt<Serv2TypeDto>();
    }

    public async Task<PagedResult<Serv2TypeDto>> PageAsync(Serv2TypeQueryDto q)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, q.ServKindId);
        return new PagedResult<Serv2TypeDto>
        {
            Total = total,
            Items = items.Adapt<List<Serv2TypeDto>>()
        };
    }

    public async Task<long> CreateAsync(Serv2TypeCreateDto dto)
    {
        await _kinds.RequireKindAsync(dto.ServKindId, dto.IsActived);
        return await _repo.InsertAsync(dto.Adapt<Serv2Type>());
    }

    public async Task UpdateAsync(long id, Serv2TypeUpdateDto dto)
    {
        var e = await _repo.GetAsync(id) ?? throw new BusinessException("记录不存在", 404);
        await _kinds.RequireKindAsync(dto.ServKindId, dto.IsActived);
        var before = AuditChanges.CaptureBefore(e);
        dto.Adapt(e);
        e.Id = id;
        await _repo.UpdateAsync(e, before);
    }

    public Task DeleteAsync(long id) => _repo.SoftDeleteAsync(id);
}
