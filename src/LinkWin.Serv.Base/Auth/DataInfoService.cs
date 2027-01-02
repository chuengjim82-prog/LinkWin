using LinkWin.Service.Localization;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repo.Base.Auth;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;
using LinkWin.Core.Localization;
using Mapster;

namespace LinkWin.Serv.Base.Auth;

public partial class DataInfoService(IDataInfoRepository repo, ILanguageResourceService texts) : IDataInfoService
{
    private Task<List<DataInfoDto>> ResolveAsync(List<DataInfo> rows, CancellationToken ct)
        => DataNames.ResolveAsync(texts, rows.Adapt<List<DataInfoDto>>(), ct, item => item.DataCode);

    public async Task<DataInfoDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var row = await repo.GetAsync(id, ct);
        return row == null ? null : (await ResolveAsync([row], ct))[0];
    }

    public async Task<PagedResult<DataInfoDto>> PageAsync(DataInfoQueryDto q, CancellationToken ct = default)
    {
        var (total, rows) = await repo.PageAsync(q.Page, q.Size, q.Keyword, q.All, ct);
        return new() { Total = total, Items = await ResolveAsync(rows, ct) };
    }
}
