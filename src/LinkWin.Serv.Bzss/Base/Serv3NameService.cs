using LinkWin.Repository;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Dtos.Bzss.Base;
using Mapster;

namespace LinkWin.Serv.Bzss.Base;

public partial class Serv3NameService : IServ3NameService
{
    private readonly IServ3NameRepository _repo;

    private readonly IServ1KindRepository _kinds;

    public Serv3NameService(IServ3NameRepository repo, IServ1KindRepository kinds)
    {
        _repo = repo;
        _kinds = kinds;
    }

    public async Task<Serv3NameDto?> GetAsync(long id, CancellationToken ct = default)
    {
        var e = await _repo.GetAsync(id, ct);
        return e == null ? null : e.Adapt<Serv3NameDto>();
    }

    public async Task<PagedResult<Serv3NameDto>> PageAsync(Serv3NameQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, q.ServKindId, ct);
        return new PagedResult<Serv3NameDto>
        {
            Total = total,
            Items = items.Adapt<List<Serv3NameDto>>()
        };
    }

    public async Task<long> CreateAsync(Serv3NameCreateDto dto)
    {
        await _kinds.RequireKindAsync(dto.ServKindId, dto.IsActived);
        var product = dto.Adapt<Serv3Name>();
        return dto.ServItemIds is { Length: > 0 } ids
            ? await _repo.SaveWithPartsAsync(product, null, ids)
            : await _repo.InsertAsync(product);
    }

    public async Task UpdateAsync(long id, Serv3NameUpdateDto dto)
    {
        var e = await _repo.GetAsync(id) ?? throw new BusinessException("记录不存在", ApiCodes.NotFound);
        await _kinds.RequireKindAsync(dto.ServKindId, dto.IsActived);
        if (e.ServKindId != dto.ServKindId) await RequireNoCompositionAsync(id);
        var before = AuditChanges.CaptureBefore(e);
        dto.Adapt(e);
        e.Id = id;
        // 未操作勾选框时不改组成，显式传空数组才清空启用项。
        if (dto.ServItemIds is { } ids)
            await _repo.SaveWithPartsAsync(e, before, ids);
        else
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
            throw new BusinessException("产品已配置服务组成，无法删除或更换业务类型");
    }
}
