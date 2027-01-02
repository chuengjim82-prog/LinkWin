using LinkWin.Core.Localization;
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
    private readonly ILanguageResourceService _texts;

    private readonly IServ1KindRepository _kinds;

    public Serv3NameService(ILanguageResourceService texts, IServ3NameRepository repo, IServ1KindRepository kinds)
    {
        _repo = repo;
        _texts = texts;
        _kinds = kinds;
    }

    public async Task<Serv3NameDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var e = await _repo.GetAsync(id, ct);
        return e == null ? null : (await CatalogNames.ResolveAsync(_texts, new List<Serv3NameDto> { e.Adapt<Serv3NameDto>() }, ct))[0];
    }

    public async Task<PagedResult<Serv3NameDto>> PageAsync(Serv3NameQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, q.ServKindId, ct);
        return new PagedResult<Serv3NameDto>
        {
            Total = total,
            Items = await CatalogNames.ResolveAsync(_texts, items.Adapt<List<Serv3NameDto>>(), ct)
        };
    }

    public Task<int> CreateAsync(Serv3NameCreateDto dto) => SaveAsync(null, dto);

    public Task UpdateAsync(int id, Serv3NameUpdateDto dto) => SaveAsync(id, dto);

    private Task<int> SaveAsync(int? id, Serv3NameCreateDto dto) =>
        CatalogNames.SaveAsync(_repo, _texts, id, dto.Names, dto.SortIndex, async (row, tx) =>
        {
            await _kinds.RequireKindAsync(dto.ServKindId, dto.IsActived);
            if (id.HasValue && row.ServKindId != dto.ServKindId) await RequireNoCompositionAsync(id.Value, tx);
            dto.Adapt(row);
        }, dto.ServItemIds is { } ids && (id.HasValue || ids.Length > 0)
            ? (product, tx) => _repo.ReplacePartsAsync(tx, product, ids)
            : null);

    public Task DeleteAsync(int id) =>
        CatalogNames.DeleteAsync(_repo, _texts, id, tx => RequireNoCompositionAsync(id, tx));

    private async Task RequireNoCompositionAsync(int id, System.Data.Common.DbTransaction tx)
    {
        if (await _repo.HasCompositionAsync(id, tx))
            throw new BusinessException("产品已配置服务组成，无法删除或更换业务类型");
    }
}
