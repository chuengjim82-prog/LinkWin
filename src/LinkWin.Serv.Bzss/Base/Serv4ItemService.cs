using LinkWin.Repository;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Dtos.Bzss.Base;
using Mapster;

namespace LinkWin.Serv.Bzss.Base;

public partial class Serv4ItemService : IServ4ItemService
{
    private readonly IServ4ItemRepository _repo;

    private readonly IServ1KindRepository _kinds;

    public Serv4ItemService(IServ4ItemRepository repo, IServ1KindRepository kinds)
    {
        _repo = repo;
        _kinds = kinds;
    }

    public async Task<Serv4ItemDto?> GetAsync(long id, CancellationToken ct = default)
    {
        var e = await _repo.GetAsync(id, ct);
        return e == null ? null : e.Adapt<Serv4ItemDto>();
    }

    public async Task<PagedResult<Serv4ItemDto>> PageAsync(Serv4ItemQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, q.ServKindId, ct);
        return new PagedResult<Serv4ItemDto>
        {
            Total = total,
            Items = items.Adapt<List<Serv4ItemDto>>()
        };
    }

    public async Task<long> CreateAsync(Serv4ItemCreateDto dto)
    {
        await _kinds.RequireKindAsync(dto.ServKindId, dto.IsActived);
        return await _repo.InsertAsync(dto.Adapt<Serv4Item>());
    }

    public async Task UpdateAsync(long id, Serv4ItemUpdateDto dto)
    {
        var e = await _repo.GetAsync(id) ?? throw new BusinessException("记录不存在", ApiCodes.NotFound);
        await _kinds.RequireKindAsync(dto.ServKindId, dto.IsActived);
        if (e.ServKindId != dto.ServKindId || e.Code != dto.Code) await RequireNoCompositionAsync(id);
        var before = AuditChanges.CaptureBefore(e);
        dto.Adapt(e);
        e.Id = id;
        await _repo.UpdateAsync(e, before);
    }

    public async Task DeleteAsync(long id)
    {
        await RequireNoCompositionAsync(id);
        await _repo.SoftDeleteAsync(id);
    }

    private async Task RequireNoCompositionAsync(long id)
    {
        if (await _repo.HasCompositionAsync(id))
            throw new BusinessException("基础服务已被产品引用，无法删除、改编码或更换业务类型");
    }
}
