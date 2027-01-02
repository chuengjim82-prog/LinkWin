using LinkWin.Core.Localization;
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
    private readonly ILanguageResourceService _texts;

    public Serv1KindService(ILanguageResourceService texts, IServ1KindRepository repo)
    {
        _repo = repo;
        _texts = texts;
    }

    public async Task<Serv1KindDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var e = await _repo.GetAsync(id, ct);
        return e == null ? null : (await CatalogNames.ResolveAsync(_texts, new List<Serv1KindDto> { e.Adapt<Serv1KindDto>() }, ct))[0];
    }

    public async Task<PagedResult<Serv1KindDto>> PageAsync(Serv1KindQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, ct);
        return new PagedResult<Serv1KindDto>
        {
            Total = total,
            Items = await CatalogNames.ResolveAsync(_texts, items.Adapt<List<Serv1KindDto>>(), ct)
        };
    }

    public Task<int> CreateAsync(Serv1KindCreateDto dto) => SaveAsync(null, dto);

    public Task UpdateAsync(int id, Serv1KindUpdateDto dto) => SaveAsync(id, dto);

    private Task<int> SaveAsync(int? id, Serv1KindCreateDto dto) =>
        CatalogNames.SaveAsync(_repo, _texts, id, dto.Names, dto.SortIndex, async (row, tx) =>
        {
            if (id.HasValue && row.Code == "HY" && dto.Code != row.Code && await _repo.HasChildrenAsync(id.Value, tx))
                throw new BusinessException("海运已配置子类型或产品，无法更改编码");
            dto.Adapt(row);
        });

    public Task DeleteAsync(int id) =>
        CatalogNames.DeleteAsync(_repo, _texts, id, async tx =>
        {
            if (await _repo.HasChildrenAsync(id, tx))
                throw new BusinessException("业务类型下仍有子类型、产品、基础服务或费用，无法删除");
        });
}
