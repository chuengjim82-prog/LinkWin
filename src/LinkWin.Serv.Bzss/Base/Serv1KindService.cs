using LinkWin.Repository;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Dtos.Bzss.Base;
using Mapster;

namespace LinkWin.Serv.Bzss.Base;

public partial class Serv1KindService : IServ1KindService
{
    private readonly IServ1KindRepository _repo;

    public Serv1KindService(IServ1KindRepository repo)
    {
        _repo = repo;
    }

    public async Task<Serv1KindDto?> GetAsync(long id, CancellationToken ct = default)
    {
        var e = await _repo.GetAsync(id, ct);
        return e == null ? null : e.Adapt<Serv1KindDto>();
    }

    public async Task<PagedResult<Serv1KindDto>> PageAsync(Serv1KindQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, ct);
        return new PagedResult<Serv1KindDto>
        {
            Total = total,
            Items = items.Adapt<List<Serv1KindDto>>()
        };
    }

    public Task<long> CreateAsync(Serv1KindCreateDto dto)
        => _repo.InsertAsync(dto.Adapt<Serv1Kind>());

    public async Task UpdateAsync(long id, Serv1KindUpdateDto dto)
    {
        var e = await _repo.GetAsync(id) ?? throw new BusinessException("记录不存在", ApiCodes.NotFound);
        if (e.Code == "HY" && dto.Code != e.Code && await _repo.HasChildrenAsync(id))
            throw new BusinessException("海运已配置子类型或产品，无法更改编码");
        var before = AuditChanges.CaptureBefore(e);
        dto.Adapt(e);
        e.Id = id;
        await _repo.UpdateAsync(e, before);
    }

    public async Task DeleteAsync(long id)
    {
        if (await _repo.HasChildrenAsync(id))
            throw new BusinessException("业务类型下仍有子类型、产品或基础服务，无法删除");
        await _repo.SoftDeleteAsync(id);
    }
}

internal static class ServiceKindRules
{
    public static async Task RequireKindAsync(this IServ1KindRepository kinds, long id, bool active)
    {
        var kind = await kinds.GetAsync(id) ?? throw new BusinessException("业务类型不存在");
        if (active && !kind.IsActived)
            throw new BusinessException("业务类型已停用");
    }
}
