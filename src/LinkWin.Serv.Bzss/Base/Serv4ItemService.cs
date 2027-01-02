using LinkWin.Core.Localization;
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
    private readonly ILanguageResourceService _texts;

    private readonly IServ1KindRepository _kinds;

    public Serv4ItemService(ILanguageResourceService texts, IServ4ItemRepository repo, IServ1KindRepository kinds)
    {
        _repo = repo;
        _texts = texts;
        _kinds = kinds;
    }

    public async Task<Serv4ItemDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var e = await _repo.GetAsync(id, ct);
        return e == null ? null : (await CatalogNames.ResolveAsync(_texts, new List<Serv4ItemDto> { e.Adapt<Serv4ItemDto>() }, ct))[0];
    }

    public async Task<PagedResult<Serv4ItemDto>> PageAsync(Serv4ItemQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, q.ServKindId, ct);
        return new PagedResult<Serv4ItemDto>
        {
            Total = total,
            Items = await CatalogNames.ResolveAsync(_texts, items.Adapt<List<Serv4ItemDto>>(), ct)
        };
    }

    public Task<int> CreateAsync(Serv4ItemCreateDto dto) => SaveAsync(null, dto);

    public Task UpdateAsync(int id, Serv4ItemUpdateDto dto) => SaveAsync(id, dto);

    private Task<int> SaveAsync(int? id, Serv4ItemCreateDto dto) =>
        CatalogNames.SaveAsync(_repo, _texts, id, dto.Names, dto.SortIndex ?? 0, async (row, tx) =>
        {
            await _kinds.RequireKindAsync(dto.ServKindId, dto.IsActived);
            if (id.HasValue && row.ServKindId != dto.ServKindId && await _repo.HasTemplateAsync(id.Value, tx))
                throw new BusinessException("基础服务已配置附件或费用，无法更换业务类型");
            if (id.HasValue && (row.ServKindId != dto.ServKindId || row.Code != dto.Code))
                await RequireNoCompositionAsync(id.Value, tx);
            dto.Adapt(row);
        });

    public Task DeleteAsync(int id) =>
        CatalogNames.DeleteAsync(_repo, _texts, id, async tx =>
        {
            if (await _repo.HasTemplateAsync(id, tx))
                throw new BusinessException("基础服务已配置附件或费用，无法删除");
            await RequireNoCompositionAsync(id, tx);
        });

    private async Task RequireNoCompositionAsync(int id, System.Data.Common.DbTransaction tx)
    {
        if (await _repo.HasStatusAsync(id, tx))
            throw new BusinessException("基础服务已被业务状态定义引用，无法删除、改编码或更换业务类型");
        if (await _repo.HasCompositionAsync(id, tx))
            throw new BusinessException("基础服务已被产品引用，无法删除、改编码或更换业务类型");
    }
}
