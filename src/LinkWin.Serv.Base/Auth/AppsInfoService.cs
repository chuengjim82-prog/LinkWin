using LinkWin.Service.Localization;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repo.Base.Auth;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;
using LinkWin.Core.Localization;
using LinkWin.Repository;
using Mapster;

namespace LinkWin.Serv.Base.Auth;

public partial class AppsInfoService(IAppsInfoRepository repo, ILanguageResourceService texts, ICrudRoleRepository roles) : IAppsInfoService
{
    private async Task<List<AppsInfoDto>> ResolveAsync(List<AppsInfo> rows, CancellationToken ct)
    {
        var items = await DataNames.ResolveAsync(texts, rows.Adapt<List<AppsInfoDto>>(), ct,
            item => item.AppsCode ?? item.Id.ToString());
        foreach (var item in items) item.AppsName = item.DisplayName;
        return items;
    }

    public async Task<AppsInfoDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var row = await repo.GetAsync(id, ct);
        return row == null ? null : (await ResolveAsync([row], ct))[0];
    }

    public async Task<PagedResult<AppsInfoDto>> PageAsync(AppsInfoQueryDto q, CancellationToken ct = default)
    {
        var (total, rows) = await repo.PageAsync(q.Page, q.Size, q.Keyword, q.All, ct);
        return new() { Total = total, Items = await ResolveAsync(rows, ct) };
    }

    public Task<int> CreateAsync(AppsInfoCreateDto dto) => SaveAsync(null, dto);
    public Task UpdateAsync(int id, AppsInfoUpdateDto dto) => SaveAsync(id, dto);

    private async Task<int> SaveAsync(int? id, AppsInfoCreateDto dto)
    {
        var name = await DataNameChange.PrepareAsync(texts, dto.Names);
        DataNameChange? adminName = null;
        if (!id.HasValue)
        {
            var translations = (await texts.GetLanguagesAsync()).Where(l => l.LangCode is "en" or "ar")
                .ToDictionary(l => l.Language, l => (string?)(l.LangCode == "en" ? "System administrator" : "مسؤول النظام"));
            adminName = new DataNameChange("系统管理员", translations);
        }
        var result = await texts.InTransactionAsync(async session =>
        {
            var tx = session.Transaction;
            var row = id.HasValue ? await repo.LockAsync(id.Value, tx) : new AppsInfo();
            var before = id.HasValue ? AuditChanges.CaptureBefore(row) : null;
            dto.Adapt(row);
            var code = row.AppsCode?.Trim() ?? "";
            var area = await repo.NameAreaAsync(tx, row);
            await name.SaveRowAsync(session, area, row, code, row.SortIndex ?? 0,
                () => repo.InsertAsync(row, tx));
            HierarchySession<CrudRole>? tree = null;
            if (id.HasValue) await repo.SaveAsync(row, tx);
            else
            {
                tree = await roles.OpenHierarchyAsync(tx);
                var admin = new CrudRole { AppsId = row.Id, RoleCode = CrudRole.AppAdminCode,
                    IsSystem = true, IsActived = true, SortIndex = 10, Remark = "" };
                await adminName!.SaveRowAsync(session, await roles.NameAreaAsync(tx, null), admin,
                    admin.RoleCode, admin.SortIndex, () => tree.InsertAsync(admin));
            }
            return (before, row, tree);
        });
        AuditChanges.Record(result.before, result.row);
        result.tree?.FlushAudit();
        return result.row.Id;
    }

    public async Task DeleteAsync(int id)
    {
        var audit = await texts.InTransactionAsync(session => repo.DeleteNamedAsync(id, session));
        audit();
    }
}
