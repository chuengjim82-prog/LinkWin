using LinkWin.Service.Localization;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repo.Base.Auth;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;
using LinkWin.Core.Localization;
using Mapster;

namespace LinkWin.Serv.Base.Auth;

public partial class CrudInfoService(ICrudInfoRepository repo, ILanguageResourceService texts) : ICrudInfoService
{
    private Task<List<CrudInfoDto>> ResolveAsync(List<CrudInfo> rows, CancellationToken ct)
        => DataNames.ResolveAsync(texts, rows.Adapt<List<CrudInfoDto>>(), ct, item => item.CrudCode);

    public async Task<CrudInfoDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var row = await repo.GetAsync(id, ct);
        return row == null ? null : (await ResolveAsync([row], ct))[0];
    }

    public async Task<PagedResult<CrudInfoDto>> PageAsync(CrudInfoQueryDto q, CancellationToken ct = default)
    {
        var (total, rows) = await repo.PageAsync(q.Page, q.Size, q.Keyword, q.All, ct);
        return new() { Total = total, Items = await ResolveAsync(rows, ct) };
    }
}
