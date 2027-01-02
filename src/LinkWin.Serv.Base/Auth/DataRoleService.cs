using LinkWin.Service.Localization;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repo.Base.Auth;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;
using LinkWin.Core.Localization;
using Mapster;

namespace LinkWin.Serv.Base.Auth;

public partial class DataRoleService(IDataRoleRepository repo, ILanguageResourceService texts, IOrganizationRepository organization) : IDataRoleService
{
    private Task<List<DataRoleDto>> ResolveAsync(List<DataRole> rows, CancellationToken ct)
        => DataNames.ResolveAsync(texts, rows.Adapt<List<DataRoleDto>>(), ct, item => item.RoleCode);

    public async Task<DataRoleDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var row = await repo.GetAsync(id, ct);
        return row == null ? null : (await ResolveAsync([row], ct))[0];
    }

    public async Task<PagedResult<DataRoleDto>> PageAsync(DataRoleQueryDto q, CancellationToken ct = default)
    {
        var (total, rows) = await repo.PageAsync(q.Page, q.Size, q.Keyword, q.All, ct);
        return new() { Total = total, Items = await ResolveAsync(rows, ct) };
    }
}
