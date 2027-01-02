using LinkWin.Core.Localization;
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
    private readonly ILanguageResourceService _texts;

    private readonly IServ1KindRepository _kinds;

    public Serv2TypeService(ILanguageResourceService texts, IServ2TypeRepository repo, IServ1KindRepository kinds)
    {
        _repo = repo;
        _texts = texts;
        _kinds = kinds;
    }

    public async Task<Serv2TypeDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var e = await _repo.GetAsync(id, ct);
        return e == null ? null : (await CatalogNames.ResolveAsync(_texts, new List<Serv2TypeDto> { e.Adapt<Serv2TypeDto>() }, ct))[0];
    }

    public async Task<PagedResult<Serv2TypeDto>> PageAsync(Serv2TypeQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, q.ServKindId, ct);
        return new PagedResult<Serv2TypeDto>
        {
            Total = total,
            Items = await CatalogNames.ResolveAsync(_texts, items.Adapt<List<Serv2TypeDto>>(), ct)
        };
    }

    public Task<int> CreateAsync(Serv2TypeCreateDto dto) => SaveAsync(null, dto);

    public Task UpdateAsync(int id, Serv2TypeUpdateDto dto) => SaveAsync(id, dto);

    private Task<int> SaveAsync(int? id, Serv2TypeCreateDto dto) =>
        CatalogNames.SaveAsync(_repo, _texts, id, dto.Names, dto.SortIndex ?? 0, async (row, tx) =>
        {
            await _kinds.RequireKindAsync(dto.ServKindId, dto.IsActived);
            if (dto.DetailType is < 1 or > 3) throw new BusinessException("请选择订单明细类型");
            if (id.HasValue && row.DetailType != dto.DetailType)
                await _repo.RequireNoOrdersAsync(id.Value, tx);
            if (id.HasValue && (row.Code != dto.Code || row.ServKindId != dto.ServKindId))
                await _repo.RequireUnusedAsync(id.Value, tx);
            dto.Adapt(row);
        });

    public Task DeleteAsync(int id) =>
        CatalogNames.DeleteAsync(_repo, _texts, id, tx => _repo.RequireUnusedAsync(id, tx));
}
