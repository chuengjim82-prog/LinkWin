using LinkWin.Repo.Base.Auth;
using LinkWin.Api.Base.Infrastructure;
using LinkWin.Api.Shared.Services;
using LinkWin.Core.Dtos;
using LinkWin.Core.Localization;
using LinkWin.Dtos.Base.Auth;
using LinkWin.Serv.Base.Auth;
using Microsoft.AspNetCore.Mvc;

namespace LinkWin.Api.Base.Controllers.Auth;

public partial class UserController
{
    [HttpGet("{id:int}/permissions")]
    [ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
    public async Task<object> Permissions(int id, [FromQuery] int? appId, [FromServices] SsoSessions sessions,
        [FromServices] IMenuTreeService menus, [FromServices] ILanguageResourceService texts,
        [FromServices] IConfiguration config, [FromServices] IPermissionRepository permissionsRepository, CancellationToken ct)
    {
        var user = await _svc.GetAsync(id, ct) ?? throw new BusinessException("用户不存在", ApiCodes.NotFound);
        var grants = await sessions.Grants(id, includeLinkedApps: true);
        var selected = appId ?? grants.FirstOrDefault(g => g.AppsCode is "BASE" or "BZSS" or "FMIS")?.Id
            ?? grants.FirstOrDefault()?.Id ?? 0;
        var report = await permissionsRepository.ReadReportAsync(id, selected, ct);
        string Period(DateTime? start, DateTime? end) =>
            start > report.Today ? "未生效" : end < report.Today ? "已过期" : "生效中";
        if (appId.HasValue && !report.Apps.Any(x => x.Id == selected))
            throw new BusinessException("应用不存在", ApiCodes.NotFound);
        var names = await texts.GetListAsync(report.Apps.Select(x => x.NameId)
            .Concat(report.Roles.Select(x => x.NameId)).Concat(report.Features.Select(x => x.NameId))
            .Where(x => x > 0).Distinct(), ct);
        string Name(int key, string code) => names.GetValueOrDefault(key)?.DisplayName ?? code;
        var apps = report.Apps.Select(a =>
        {
            var g = grants.SingleOrDefault(x => x.Id == a.Id);
            var period = Period(a.Start, a.End);
            return new
            {
                a.Id, a.Code, Name = Name(a.NameId, a.Code), Allowed = g != null,
                Status = !user.IsActived ? "账号停用" : g?.IsAdmin == true ? "系统管理员" :
                    g?.AppAdmin == true ? "应用管理员" : g != null ? "已授权" :
                    period == "生效中" ? "未授权" : period
            };
        }).ToList();
        var active = grants.SingleOrDefault(x => x.Id == selected);
        var admin = active?.IsAdmin == true;
        var local = active?.AppsCode is "BASE" or "BZSS" or "FMIS";
        List<MenuTreeDto> tree = [];
        var scopes = new List<object>();
        FunctionPermissions? permissions = null;
        if (local)
        {
            permissions = await FunctionPermissions.Load(permissionsRepository, selected, id, ct);
            tree = await menus.GetMenuTreeAsync(active!.AppsCode, ct);
            if (!admin)
            {
                RbacController.RemoveAdminMenus(tree, grants.Any(g => g.AppAdmin));
                permissions.Filter(tree);
            }
            foreach (var feature in report.Features.Where(f => f.Code == "company.view" ||
                active.AppsCode == "BZSS" && (f.Code is "customer.view" or "supplier.view")))
            {
                bool company = feature.Code == "company.view";
                var allowed = admin || permissions.AllowsList(feature.Code);
                int[]? ids = null;
                if (!admin && feature.Resource != 0)
                    ids = company ? await permissionsRepository.ReadCompanyIdsAsync(selected, id, ct)
                        : await CreatorScope.ResolveForUserAsync(config, id, active.AppsCode, feature.Code, ct);
                var labels = ids == null ? new List<string>() : await permissionsRepository.ReadLabelsAsync(ids, company, ct);
                scopes.Add(new
                {
                    feature.Code, Name = Name(feature.NameId, feature.Code), feature.ResourceCode, Allowed = allowed,
                    Reason = admin ? "系统管理员" : feature.Resource == 0 ? "未绑定数据资源" :
                        feature.ResourceCode == null ? "资源无效" : ids == null ? "全部数据" :
                        ids.Length == 0 ? "无匹配范围" : company ? "指定公司范围" : "可见记录的创建人",
                    Labels = labels
                });
            }
        }
        var roles = report.Roles.Select(r => new
        {
            r.Data, r.Id, r.Code, Name = Name(r.NameId, r.Code), r.Start, r.End,
            Status = !r.Enabled ? "角色停用" : Period(r.Start, r.End),
            Rules = report.Rules.Where(x => r.Data && x.RoleId == r.Id)
        }).ToList();
        return new
        {
            Apps = apps, Selected = selected, Local = local, Menus = tree, Roles = roles, Scopes = scopes,
            Features = report.Features.Select(f => new
            {
                f.Code, Name = Name(f.NameId, f.Code), f.ResourceCode,
                Granted = local && (admin || permissions!.Granted(f.Id)),
                Sources = roles.Where(r => !r.Data && report.Sources.TryGetValue(f.Id, out var sources)
                    && sources.Contains(r.Id)).Select(r => new { r.Code, r.Status }),
                Routes = permissions?.Routes(f.Id, admin) ?? []
            })
        };
    }
}
